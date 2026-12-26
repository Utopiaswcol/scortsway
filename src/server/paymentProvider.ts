import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  getBillingDescriptor,
  getCardPaymentsConfig,
  getNowPaymentsConfig,
  normalizeUsdtCurrency,
  usdtNetworkLabel,
  type CardProviderKind,
  type UsdtNetworkCurrency,
} from './paymentConfig';

export type PaymentProviderKind =
  | 'nowpayments'
  | 'wompi'
  | 'payu'
  | 'stripe'
  | 'ccbill'
  | 'segpay'
  | 'simulated';

export type PaymentKind = 'tokens' | 'membership';
export type PaymentResolutionStatus = 'confirmed' | 'pending' | 'failed';

export interface PaymentIntentInput {
  paymentId: number;
  userId: number;
  kind: PaymentKind;
  plan: string;
  tokensAmount: number;
  amountUsd: number;
  amountCop: number;
  /** Red USDT deseada para NOWPayments: usdttrc20 | usdterc20 | usdtbsc */
  payCurrency?: UsdtNetworkCurrency | string;
  /** Descripción legible del pedido */
  orderDescription?: string;
  /** Optional gateway token / reference supplied by an external checkout SDK. */
  paymentToken?: string;
  /** Explicit failure trigger for QA / automated negative-path verification. */
  simulateFail?: boolean;
  /** Fuerza Wompi o PayU aunque el proveedor activo sea otro. */
  forceProvider?: PaymentProviderKind;
}

export interface PaymentValidationResult {
  ok: boolean;
  status: PaymentResolutionStatus;
  provider: PaymentProviderKind | 'unconfigured';
  providerRef: string;
  payAddress?: string;
  payAmount?: number;
  payCurrency?: string;
  networkLabel?: string;
  expiresAt?: string;
  qrUri?: string;
  checkoutUrl?: string;
  billingDescriptor?: string;
  reason?: string;
  httpStatus?: number;
  raw?: unknown;
}

export interface WebhookVerificationInput {
  rawBody: string;
  signature: string;
  secret?: string;
}

export interface ParsedWebhookEvent {
  paymentId?: number;
  providerRef?: string;
  status: 'confirmed' | 'pending' | 'failed' | 'ignored';
  rawStatus: string;
  provider: PaymentProviderKind;
  payAmount?: number;
  actuallyPaid?: number;
  payCurrency?: string;
}

export interface CardCheckoutSessionInput {
  paymentId: number;
  userId: number;
  kind: PaymentKind;
  plan: string;
  amountUsd: number;
  returnUrl?: string;
  countryCode?: string;
}

export interface CardCheckoutSessionResult {
  ok: boolean;
  enabled: boolean;
  provider: CardProviderKind;
  checkoutUrl?: string;
  sessionRef?: string;
  billingDescriptor: string;
  reason?: string;
}

const REAL_PROVIDERS = new Set<PaymentProviderKind>(['nowpayments', 'wompi', 'payu', 'stripe', 'ccbill', 'segpay']);

export function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function isSimulatedAllowedInProd(): boolean {
  return String(process.env.SWAY_ALLOW_SIMULATED_PAYMENTS || '').trim() === '1';
}

export function activePaymentProvider(): PaymentProviderKind | 'unconfigured' {
  const raw = String(process.env.SWAY_PAYMENT_PROVIDER || '').trim().toLowerCase();
  if (raw === 'nowpayments' || raw === 'wompi' || raw === 'payu' || raw === 'stripe') {
    return raw;
  }
  if (raw === 'ccbill' || raw === 'segpay') {
    const cardCfg = getCardPaymentsConfig();
    return cardCfg.enabled ? raw : 'unconfigured';
  }
  if (raw === 'simulated') {
    if (isProductionEnv() && !isSimulatedAllowedInProd()) return 'unconfigured';
    return 'simulated';
  }
  // Si hay NOWPAYMENTS_API_KEY configurada sin SWAY_PAYMENT_PROVIDER explícito, usar nowpayments.
  if (getNowPaymentsConfig().configured) {
    return 'nowpayments';
  }
  // Por defecto: en producción bloqueado salvo SWAY_ALLOW_SIMULATED_PAYMENTS=1; en desarrollo simulated.
  if (isProductionEnv()) {
    return isSimulatedAllowedInProd() ? 'simulated' : 'unconfigured';
  }
  return 'simulated';
}

export function hasRealGatewayCredentials(provider = activePaymentProvider()): boolean {
  if (provider === 'nowpayments') {
    return getNowPaymentsConfig().configured;
  }
  if (provider === 'ccbill') {
    const c = getCardPaymentsConfig().ccbill;
    return getCardPaymentsConfig().enabled && Boolean(c.clientAccnum && c.clientSubacc && c.flexFormId);
  }
  if (provider === 'segpay') {
    const s = getCardPaymentsConfig().segpay;
    return getCardPaymentsConfig().enabled && Boolean(s.packageId && s.merchantId);
  }
  if (provider === 'wompi') {
    const publicKey = String(process.env.WOMPI_PUBLIC_KEY || process.env.SWAY_PAYMENT_PUBLIC_KEY || '').trim();
    const integrity = String(process.env.WOMPI_INTEGRITY_SECRET || process.env.SWAY_PAYMENT_WEBHOOK_SECRET || '').trim();
    return Boolean(publicKey && integrity);
  }
  if (provider === 'payu') {
    return Boolean(String(process.env.PAYU_MERCHANT_ID || '').trim() && String(process.env.PAYU_ACCOUNT_ID || '').trim() && String(process.env.PAYU_API_KEY || process.env.SWAY_PAYMENT_SECRET_KEY || '').trim());
  }
  const publicKey = String(process.env.SWAY_PAYMENT_PUBLIC_KEY || '').trim();
  const secretKey = String(process.env.SWAY_PAYMENT_SECRET_KEY || '').trim();
  return Boolean(publicKey && secretKey);
}

export function paymentGatewaySummary() {
  const provider = activePaymentProvider();
  const nowp = getNowPaymentsConfig();
  const card = getCardPaymentsConfig();
  const webhookSecretConfigured =
    provider === 'nowpayments'
      ? nowp.webhookConfigured
      : Boolean(String(process.env.SWAY_PAYMENT_WEBHOOK_SECRET || '').trim());

  return {
    provider,
    realGatewayReady: provider !== 'simulated' && provider !== 'unconfigured' && hasRealGatewayCredentials(provider),
    webhookSecretConfigured,
    nowpaymentsSandbox: nowp.sandbox,
    nowpaymentsDefaultCurrency: nowp.defaultCurrency,
    cardEnabled: card.enabled,
    cardProvider: card.provider,
    billingDescriptor: getBillingDescriptor(),
  };
}

/**
 * Ordenamiento recursivo alfabético de llaves JSON según la especificación oficial de NOWPayments IPN.
 * Ref: https://documenter.getpostman.com/view/7907941/S1a32n38 (IPN signature verification).
 */
export function sortObjectKeysRecursively(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sortObjectKeysRecursively(item));
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = sortObjectKeysRecursively(record[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Verificación oficial de firma IPN de NOWPayments con HMAC-SHA512.
 * Ordena recursivamente las llaves del JSON alfabéticamente antes de serializar y firmar con SHA-512.
 */
export function verifyNowPaymentsSignature(
  payloadObj: Record<string, unknown>,
  signatureHeader: string,
  ipnSecret?: string
): boolean {
  const secret = String(ipnSecret || getNowPaymentsConfig().ipnSecret || '').trim();
  const rawSig = String(signatureHeader || '').trim().toLowerCase();
  if (!secret || !rawSig || !payloadObj || typeof payloadObj !== 'object') return false;

  const sorted = sortObjectKeysRecursively(payloadObj);
  const serialized = JSON.stringify(sorted);
  const expected = createHmac('sha512', secret).update(serialized, 'utf8').digest('hex').toLowerCase();

  const a = Buffer.from(rawSig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Mapeo estricto de estados de NOWPayments:
 * - Solo 'finished' y 'confirmed' confirman y acreditan tokens/membresía.
 * - 'waiting', 'confirming', 'sending', 'partially_paid' quedan en 'pending' (registrados).
 * - 'failed', 'expired', 'refunded' marcan fallo sin acreditar jamás tokens.
 */
export function parseNowPaymentsWebhook(body: Record<string, unknown>): ParsedWebhookEvent {
  const rawStatus = String(body.payment_status || body.status || '').trim().toLowerCase();
  const orderId = String(body.order_id || '').trim();
  const orderMatch = orderId.match(/(\d+)$/);
  const parsedId = Number(body.paymentId ?? (orderMatch ? orderMatch[1] : NaN));
  const paymentId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined;
  const providerRef = String(body.payment_id || body.providerRef || '').trim() || undefined;

  const payAmount = Number(body.pay_amount);
  const actuallyPaid = Number(body.actually_paid);
  const payCurrency = String(body.pay_currency || '').trim().toLowerCase() || undefined;

  let status: ParsedWebhookEvent['status'] = 'ignored';
  if (rawStatus === 'finished' || rawStatus === 'confirmed') {
    status = 'confirmed';
  } else if (
    rawStatus === 'waiting' ||
    rawStatus === 'confirming' ||
    rawStatus === 'sending' ||
    rawStatus === 'partially_paid'
  ) {
    status = 'pending';
  } else if (rawStatus === 'failed' || rawStatus === 'expired' || rawStatus === 'refunded') {
    status = 'failed';
  }

  return {
    paymentId,
    providerRef,
    status,
    rawStatus,
    provider: 'nowpayments',
    payAmount: Number.isFinite(payAmount) ? payAmount : undefined,
    actuallyPaid: Number.isFinite(actuallyPaid) ? actuallyPaid : undefined,
    payCurrency,
  };
}

function buildUsdtQrUri(payCurrency: UsdtNetworkCurrency, payAddress: string, payAmount: number): string {
  if (!payAddress) return '';
  const amt = Number.isFinite(payAmount) && payAmount > 0 ? payAmount : 0;
  if (payCurrency === 'usdttrc20') {
    return amt > 0 ? `tron:${payAddress}?amount=${amt}` : payAddress;
  }
  if (payCurrency === 'usdterc20') {
    return amt > 0 ? `ethereum:${payAddress}?value=${amt}` : payAddress;
  }
  return payAddress;
}

/**
 * Crea un pago real en NOWPayments (POST /v1/payment) para USDT internacional.
 * Nunca acredita tokens de forma síncrona: siempre retorna status='pending'.
 */
export async function createNowPaymentsPayment(input: PaymentIntentInput): Promise<PaymentValidationResult> {
  const cfg = getNowPaymentsConfig();
  const billingDescriptor = getBillingDescriptor();
  if (!cfg.configured) {
    return {
      ok: false,
      status: 'failed',
      provider: 'nowpayments',
      providerRef: '',
      billingDescriptor,
      reason: 'NOWPayments no tiene NOWPAYMENTS_API_KEY configurada. No se acreditaron tokens ni membresía.',
      httpStatus: 503,
    };
  }

  const payCurrency = normalizeUsdtCurrency(input.payCurrency || cfg.defaultCurrency);
  const networkLabel = usdtNetworkLabel(payCurrency);
  const orderId = `sway_${input.kind}_${input.paymentId}`;
  const orderDescription =
    input.orderDescription ||
    (input.kind === 'tokens'
      ? `${billingDescriptor} - ${input.tokensAmount} tokens`
      : `${billingDescriptor} - Plan ${input.plan}`);

  const payload = {
    price_amount: Number(input.amountUsd.toFixed(2)),
    price_currency: 'usd',
    pay_currency: payCurrency,
    order_id: orderId,
    order_description: orderDescription,
    ipn_callback_url: cfg.ipnCallbackUrl,
  };

  try {
    const response = await fetch(`${cfg.baseUrl}/payment`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': cfg.apiKey,
      },
      body: JSON.stringify(payload),
    });

    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      const apiMsg = String(data.message || data.error || `NOWPayments respondió HTTP ${response.status}`).trim();
      return {
        ok: false,
        status: 'failed',
        provider: 'nowpayments',
        providerRef: '',
        payCurrency,
        networkLabel,
        billingDescriptor,
        reason: `No se pudo iniciar el pago USDT en NOWPayments: ${apiMsg}`,
        httpStatus: response.status >= 400 && response.status < 500 ? response.status : 502,
        raw: data,
      };
    }

    const providerRef = String(data.payment_id || '').trim();
    const payAddress = String(data.pay_address || '').trim();
    const payAmount = Number(data.pay_amount || input.amountUsd);
    const expiresAt = String(
      data.expiration_estimate_date || new Date(Date.now() + 20 * 60 * 1000).toISOString()
    ).trim();

    if (!providerRef || !payAddress) {
      return {
        ok: false,
        status: 'failed',
        provider: 'nowpayments',
        providerRef,
        payCurrency,
        networkLabel,
        billingDescriptor,
        reason: 'NOWPayments no devolvió una dirección de pago válida. Intenta de nuevo.',
        httpStatus: 502,
        raw: data,
      };
    }

    return {
      ok: true,
      status: 'pending',
      provider: 'nowpayments',
      providerRef,
      payAddress,
      payAmount: Number.isFinite(payAmount) ? Number(payAmount.toFixed(6)) : Number(input.amountUsd.toFixed(2)),
      payCurrency,
      networkLabel,
      expiresAt,
      qrUri: buildUsdtQrUri(payCurrency, payAddress, payAmount),
      billingDescriptor,
      httpStatus: 202,
      raw: data,
    };
  } catch (err) {
    return {
      ok: false,
      status: 'failed',
      provider: 'nowpayments',
      providerRef: '',
      payCurrency,
      networkLabel,
      billingDescriptor,
      reason: `Error de red al conectar con NOWPayments: ${err instanceof Error ? err.message : 'sin respuesta'}`,
      httpStatus: 502,
    };
  }
}

/**
 * Inicia y valida una intención de pago (soporta NOWPayments asíncrono, pasarelas tradicionales y modo simulado dev/staging).
 * Regla estricta: NUNCA acredita tokens ni membresía sin confirmación real del webhook en producción.
 */
export async function initiatePaymentIntent(input: PaymentIntentInput): Promise<PaymentValidationResult> {
  const provider = input.forceProvider || activePaymentProvider();
  const billingDescriptor = getBillingDescriptor();
  const hasValidAmount =
    (Number.isFinite(input.amountUsd) && input.amountUsd > 0) ||
    (Number.isFinite(input.amountCop) && input.amountCop > 0);

  if (!Number.isInteger(input.userId) || input.userId <= 0 || !hasValidAmount) {
    return {
      ok: false,
      status: 'failed',
      provider,
      providerRef: '',
      billingDescriptor,
      reason: 'Monto o referencia de pago inválidos.',
      httpStatus: 400,
    };
  }

  if (provider === 'unconfigured') {
    return {
      ok: false,
      status: 'failed',
      provider: 'unconfigured',
      providerRef: '',
      billingDescriptor,
      reason: 'La pasarela de pagos real no está configurada en producción. No se acreditaron tokens ni membresía.',
      httpStatus: 503,
    };
  }

  const token = String(input.paymentToken || '').trim();
  if (input.simulateFail === true || token.toLowerCase() === 'fail') {
    return {
      ok: false,
      status: 'failed',
      provider,
      providerRef: `fail_${input.kind}_${input.paymentId}_${randomBytes(3).toString('hex')}`,
      billingDescriptor,
      reason: 'El pago no pudo ser validado por la pasarela. No se acreditaron tokens ni membresía.',
      httpStatus: 402,
    };
  }

  if (provider === 'nowpayments') {
    return createNowPaymentsPayment(input);
  }

  if (provider === 'wompi' || provider === 'payu') {
    return createLocalGatewayCheckout(input, provider);
  }

  if (REAL_PROVIDERS.has(provider)) {
    if (!hasRealGatewayCredentials(provider)) {
      return {
        ok: false,
        status: 'failed',
        provider,
        providerRef: '',
        billingDescriptor,
        reason: `La pasarela ${provider.toUpperCase()} no tiene credenciales completas. No se acreditaron tokens ni membresía.`,
        httpStatus: 503,
      };
    }

    const providerRef =
      token.length >= 6
        ? token.slice(0, 120)
        : `${provider}_${input.kind}_${input.paymentId}_${Date.now()}_${randomBytes(4).toString('hex')}`;

    return {
      ok: true,
      status: 'pending',
      provider,
      providerRef,
      billingDescriptor,
      httpStatus: 202,
    };
  }

  // Simulated mode (solo desarrollo, o staging con SWAY_ALLOW_SIMULATED_PAYMENTS=1).
  return {
    ok: true,
    status: 'confirmed',
    provider: 'simulated',
    providerRef: `sim_${input.kind}_${input.paymentId}_${Date.now()}_${randomBytes(4).toString('hex')}`,
    billingDescriptor,
    httpStatus: 200,
  };
}

/** Alias síncrono heredado (para pasarelas no-async). */
export function validatePaymentIntent(input: PaymentIntentInput): PaymentValidationResult {
  const provider = activePaymentProvider();
  const billingDescriptor = getBillingDescriptor();
  const hasValidAmount =
    (Number.isFinite(input.amountUsd) && input.amountUsd > 0) ||
    (Number.isFinite(input.amountCop) && input.amountCop > 0);

  if (!Number.isInteger(input.userId) || input.userId <= 0 || !hasValidAmount) {
    return {
      ok: false,
      status: 'failed',
      provider,
      providerRef: '',
      billingDescriptor,
      reason: 'Monto o referencia de pago inválidos.',
      httpStatus: 400,
    };
  }
  if (provider === 'unconfigured') {
    return {
      ok: false,
      status: 'failed',
      provider: 'unconfigured',
      providerRef: '',
      billingDescriptor,
      reason: 'La pasarela de pagos real no está configurada en producción. No se acreditaron tokens ni membresía.',
      httpStatus: 503,
    };
  }
  if (provider === 'simulated') {
    return {
      ok: true,
      status: 'confirmed',
      provider: 'simulated',
      providerRef: `sim_${input.kind}_${input.paymentId}_${Date.now()}_${randomBytes(4).toString('hex')}`,
      billingDescriptor,
      httpStatus: 200,
    };
  }
  return {
    ok: true,
    status: 'pending',
    provider,
    providerRef: `${provider}_${input.kind}_${input.paymentId}_${Date.now()}`,
    billingDescriptor,
    httpStatus: 202,
  };
}

/**
 * Constant-time HMAC-SHA256 webhook signature verifier (Wompi / PayU / Stripe / genérico).
 */
export function verifyWebhookSignature(input: WebhookVerificationInput): boolean {
  const secret = String(input.secret || process.env.SWAY_PAYMENT_WEBHOOK_SECRET || '').trim();
  const rawSig = String(input.signature || '').trim();
  if (!secret || !rawSig || !input.rawBody) return false;

  const normalizedSig = rawSig.replace(/^sha256=/i, '').trim().toLowerCase();
  const expected = createHmac('sha256', secret).update(input.rawBody, 'utf8').digest('hex').toLowerCase();
  const a = Buffer.from(normalizedSig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * Normalizes incoming webhook payloads from Wompi, PayU, Stripe or generic gateway callbacks.
 */
export function parsePaymentWebhookEvent(body: Record<string, unknown>): ParsedWebhookEvent {
  if (body.payment_status !== undefined || body.pay_address !== undefined) {
    return parseNowPaymentsWebhook(body);
  }

  const active = activePaymentProvider();
  const provider: PaymentProviderKind =
    active === 'wompi' || active === 'payu' || active === 'stripe' ? active : 'wompi';

  const dataObj = (body.data && typeof body.data === 'object' ? body.data : null) as Record<string, unknown> | null;
  const txObj = (dataObj?.transaction && typeof dataObj.transaction === 'object'
    ? dataObj.transaction
    : dataObj?.object && typeof dataObj.object === 'object'
      ? dataObj.object
      : null) as Record<string, unknown> | null;

  const rawPaymentId =
    body.paymentId ??
    (txObj?.metadata && typeof txObj.metadata === 'object'
      ? (txObj.metadata as Record<string, unknown>).paymentId
      : undefined);
  const parsedId = Number(rawPaymentId);
  const paymentId = Number.isInteger(parsedId) && parsedId > 0 ? parsedId : undefined;

  const providerRef = String(
    body.providerRef ||
      body.reference ||
      txObj?.reference ||
      txObj?.id ||
      body.reference_sale ||
      ''
  ).trim();

  const rawStatus = String(body.status || txObj?.status || body.state_pol || '')
    .trim()
    .toLowerCase();

  const confirmedStates = new Set(['confirmed', 'paid', 'approved', 'succeeded', 'complete', 'completed', '4']);
  const failedStates = new Set(['failed', 'declined', 'voided', 'error', 'canceled', 'cancelled', 'expired', '6', '5']);

  let status: 'confirmed' | 'failed' | 'ignored' = 'ignored';
  if (confirmedStates.has(rawStatus)) status = 'confirmed';
  else if (failedStates.has(rawStatus)) status = 'failed';

  return { paymentId, providerRef: providerRef || undefined, status, rawStatus, provider };
}

/* ============================================================================
 * Fase 2 (preparada, inactiva mientras CARD_PAYMENTS_ENABLED !== '1')
 * Adaptadores para CCBill y Segpay con soporte de facturación discreta.
 * ========================================================================== */

export async function createCardCheckoutSession(input: CardCheckoutSessionInput): Promise<CardCheckoutSessionResult> {
  const cfg = getCardPaymentsConfig();
  if (!cfg.enabled) {
    return {
      ok: false,
      enabled: false,
      provider: cfg.provider,
      billingDescriptor: cfg.billingDescriptor,
      reason: 'Los pagos con tarjeta internacional (Fase 2: CCBill / Segpay) están preparados pero aún no activados.',
    };
  }

  const sessionRef = `${cfg.provider}_${input.kind}_${input.paymentId}_${randomBytes(4).toString('hex')}`;
  if (cfg.provider === 'ccbill') {
    const c = cfg.ccbill;
    if (!c.clientAccnum || !c.clientSubacc || !c.flexFormId) {
      return {
        ok: false,
        enabled: true,
        provider: 'ccbill',
        billingDescriptor: cfg.billingDescriptor,
        reason: 'Faltan credenciales CCBILL_CLIENT_ACCNUM / CCBILL_CLIENT_SUBACC / CCBILL_FLEX_FORM_ID.',
      };
    }
    const qs = new URLSearchParams({
      clientSubacc: c.clientSubacc,
      initialPrice: input.amountUsd.toFixed(2),
      currencyCode: '840',
      customRef: sessionRef,
    });
    return {
      ok: true,
      enabled: true,
      provider: 'ccbill',
      sessionRef,
      checkoutUrl: `https://api.ccbill.com/wap-frontflex/flexforms/${encodeURIComponent(c.flexFormId)}?${qs.toString()}`,
      billingDescriptor: cfg.billingDescriptor,
    };
  }

  const s = cfg.segpay;
  if (!s.packageId || !s.merchantId) {
    return {
      ok: false,
      enabled: true,
      provider: 'segpay',
      billingDescriptor: cfg.billingDescriptor,
      reason: 'Faltan credenciales SEGPAY_PACKAGE_ID / SEGPAY_MERCHANT_ID.',
    };
  }
  const qs = new URLSearchParams({
    'x-eticketid': `${s.packageId}:${s.merchantId}`,
    amount: input.amountUsd.toFixed(2),
    currency: 'USD',
    reference: sessionRef,
  });
  return {
    ok: true,
    enabled: true,
    provider: 'segpay',
    sessionRef,
    checkoutUrl: `https://secure2.segpay.com/billing/poset.cgi?${qs.toString()}`,
    billingDescriptor: cfg.billingDescriptor,
  };
}

export function usdCopRate(): number {
  const rate = Number(process.env.SWAY_USD_COP_RATE || 4000);
  return Number.isFinite(rate) && rate > 0 ? rate : 4000;
}

export function usdToCop(amountUsd: number): number {
  return Math.max(1, Math.round(Number(amountUsd || 0) * usdCopRate()));
}

/** Checkout Wompi (tarjetas, PSE, Nequi, Daviplata) o PayU si esas son las llaves activas. */
export function createLocalGatewayCheckout(
  input: PaymentIntentInput,
  provider: 'wompi' | 'payu'
): PaymentValidationResult {
  const billingDescriptor = getBillingDescriptor();
  const amountCop = input.amountCop > 0 ? Math.round(input.amountCop) : usdToCop(input.amountUsd);
  const reference = `SWAY-${input.paymentId}`;
  const amountInCents = amountCop * 100;

  if (provider === 'wompi') {
    const publicKey = String(process.env.WOMPI_PUBLIC_KEY || process.env.SWAY_PAYMENT_PUBLIC_KEY || '').trim();
    const integrity = String(process.env.WOMPI_INTEGRITY_SECRET || process.env.SWAY_PAYMENT_WEBHOOK_SECRET || '').trim();
    if (!publicKey || !integrity) {
      return {
        ok: false,
        status: 'failed',
        provider,
        providerRef: '',
        billingDescriptor,
        reason: 'Wompi no tiene llave pública e integridad configuradas. No se acreditaron tokens.',
        httpStatus: 503,
      };
    }
    const wompiSig = createHash('sha256').update(`${reference}${amountInCents}COP${integrity}`, 'utf8').digest('hex');
    const base = String(process.env.PUBLIC_BASE_URL || '').replace(/\/$/, '');
    const qs = new URLSearchParams({
      'public-key': publicKey,
      currency: 'COP',
      'amount-in-cents': String(amountInCents),
      reference,
      'signature:integrity': wompiSig,
    });
    if (base) qs.set('redirect-url', `${base}/?pago=ok`);
    return {
      ok: true,
      status: 'pending',
      provider,
      providerRef: reference,
      checkoutUrl: `https://checkout.wompi.co/p/?${qs.toString()}`,
      billingDescriptor,
      httpStatus: 202,
    };
  }

  const merchantId = String(process.env.PAYU_MERCHANT_ID || '').trim();
  const accountId = String(process.env.PAYU_ACCOUNT_ID || '').trim();
  const apiKey = String(process.env.PAYU_API_KEY || process.env.SWAY_PAYMENT_SECRET_KEY || '').trim();
  if (!merchantId || !accountId || !apiKey) {
    return {
      ok: false,
      status: 'failed',
      provider,
      providerRef: '',
      billingDescriptor,
      reason: 'PayU no tiene comercio, cuenta y API key configurados. No se acreditaron tokens.',
      httpStatus: 503,
    };
  }
  const signature = createHashPayu(`${apiKey}~${merchantId}~${reference}~${amountCop}~COP`);
  const qs = new URLSearchParams({
    merchantId,
    accountId,
    description: input.orderDescription || `Scortsway ${input.kind}`,
    referenceCode: reference,
    amount: String(amountCop),
    tax: '0',
    taxReturnBase: '0',
    currency: 'COP',
    signature,
    test: process.env.PAYU_TEST === '1' ? '1' : '0',
    buyerEmail: '',
    responseUrl: `${String(process.env.PUBLIC_BASE_URL || '').replace(/\/$/, '')}/?pago=ok`,
    confirmationUrl: `${String(process.env.PUBLIC_BASE_URL || '').replace(/\/$/, '')}/api/sway/payments/webhook`,
  });
  return {
    ok: true,
    status: 'pending',
    provider,
    providerRef: reference,
    checkoutUrl: `https://checkout.payulatam.com/ppp-web-gateway-payu/?${qs.toString()}`,
    billingDescriptor,
    httpStatus: 202,
  };
}

function createHashPayu(value: string): string {
  return createHash('md5').update(value, 'utf8').digest('hex');
}

function safeEqualText(left: string, right: string): boolean {
  const a = Buffer.from(left, 'utf8');
  const b = Buffer.from(right, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function readPath(source: unknown, path: string): string {
  const parts = path.split('.').filter(Boolean);
  let cursor: unknown = source;
  for (const part of parts) {
    if (!cursor || typeof cursor !== 'object') return '';
    cursor = (cursor as Record<string, unknown>)[part];
  }
  if (cursor === undefined || cursor === null) return '';
  return String(cursor);
}

/** Checksum oficial de eventos Wompi: properties + timestamp + secreto de eventos. */
export function verifyWompiEvent(body: Record<string, unknown>, headerChecksum = ''): boolean {
  const secret = String(process.env.WOMPI_EVENTS_SECRET || process.env.SWAY_PAYMENT_WEBHOOK_SECRET || '').trim();
  const signature = body.signature && typeof body.signature === 'object' ? (body.signature as Record<string, unknown>) : null;
  const properties = Array.isArray(signature?.properties) ? signature.properties.map((item) => String(item)) : [];
  const timestamp = body.timestamp;
  const received = String(headerChecksum || signature?.checksum || '').trim().toUpperCase();
  if (!secret || !signature || properties.length === 0 || timestamp === undefined || timestamp === null || !received) return false;
  const data = body.data && typeof body.data === 'object' ? body.data : {};
  const chain = `${properties.map((prop) => readPath(data, prop)).join('')}${String(timestamp)}${secret}`;
  const expected = createHash('sha256').update(chain, 'utf8').digest('hex').toUpperCase();
  return safeEqualText(received, expected);
}

function payuSignatureValue(value: unknown): string {
  const raw = String(value ?? '').trim();
  const parts = raw.split('.');
  if (parts.length === 1) return `${parts[0] || '0'}.0`;
  if (parts[1].length > 1 && parts[1][1] !== '0') return `${parts[0]}.${parts[1].slice(0, 2)}`;
  return `${parts[0]}.${parts[1][0] || '0'}`;
}

/** Firma de la URL de confirmación PayU. */
export function verifyPayuConfirmation(body: Record<string, unknown>): boolean {
  const apiKey = String(process.env.PAYU_API_KEY || process.env.SWAY_PAYMENT_SECRET_KEY || '').trim();
  const merchantId = String(body.merchant_id || '').trim();
  const reference = String(body.reference_sale || '').trim();
  const currency = String(body.currency || '').trim();
  const state = String(body.state_pol || '').trim();
  const received = String(body.sign || '').trim().toLowerCase();
  if (!apiKey || !merchantId || !reference || !currency || !state || !received) return false;
  const expectedMerchant = String(process.env.PAYU_MERCHANT_ID || '').trim();
  if (expectedMerchant && merchantId !== expectedMerchant) return false;
  const expected = createHashPayu(`${apiKey}~${merchantId}~${reference}~${payuSignatureValue(body.value)}~${currency}~${state}`);
  return safeEqualText(received, expected);
}

export function gatewayPaidAmountCop(body: Record<string, unknown>): number | null {
  const data = body.data && typeof body.data === 'object' ? (body.data as Record<string, unknown>) : null;
  const tx = data?.transaction && typeof data.transaction === 'object' ? (data.transaction as Record<string, unknown>) : null;
  if (tx?.amount_in_cents !== undefined) {
    const cents = Number(tx.amount_in_cents);
    return Number.isFinite(cents) ? Math.round(cents / 100) : null;
  }
  if (body.value !== undefined) {
    const value = Number(body.value);
    return Number.isFinite(value) ? Math.round(value) : null;
  }
  return null;
}

export function verifyCardWebhook(
  provider: CardProviderKind,
  rawBody: string,
  signature: string
): boolean {
  const cfg = getCardPaymentsConfig();
  if (!cfg.enabled) return false;
  const secret = provider === 'segpay' ? cfg.segpay.webhookSecret : cfg.ccbill.salt;
  if (!secret || !signature || !rawBody) return false;
  return verifyWebhookSignature({ rawBody, signature, secret });
}
