import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export type PaymentProviderKind = 'wompi' | 'payu' | 'stripe' | 'simulated';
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
  /** Optional gateway token / reference supplied by an external checkout SDK. */
  paymentToken?: string;
  /** Explicit failure trigger for QA / automated negative-path verification. */
  simulateFail?: boolean;
}

export interface PaymentValidationResult {
  ok: boolean;
  status: PaymentResolutionStatus;
  provider: PaymentProviderKind | 'unconfigured';
  providerRef: string;
  reason?: string;
  httpStatus?: number;
}

export interface WebhookVerificationInput {
  rawBody: string;
  signature: string;
  secret?: string;
}

export interface ParsedWebhookEvent {
  paymentId?: number;
  providerRef?: string;
  status: 'confirmed' | 'failed' | 'ignored';
  rawStatus: string;
  provider: PaymentProviderKind;
}

const REAL_PROVIDERS = new Set<PaymentProviderKind>(['wompi', 'payu', 'stripe']);

export function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function isSimulatedAllowedInProd(): boolean {
  return String(process.env.SWAY_ALLOW_SIMULATED_PAYMENTS || '').trim() === '1';
}

export function activePaymentProvider(): PaymentProviderKind | 'unconfigured' {
  const raw = String(process.env.SWAY_PAYMENT_PROVIDER || '').trim().toLowerCase();
  if (raw === 'wompi' || raw === 'payu' || raw === 'stripe') {
    return raw;
  }
  if (raw === 'simulated') {
    if (isProductionEnv() && !isSimulatedAllowedInProd()) return 'unconfigured';
    return 'simulated';
  }
  // Default when SWAY_PAYMENT_PROVIDER is omitted:
  // - In production: disabled unless explicitly opted in for staging via SWAY_ALLOW_SIMULATED_PAYMENTS=1.
  // - In development: simulated.
  if (isProductionEnv()) {
    return isSimulatedAllowedInProd() ? 'simulated' : 'unconfigured';
  }
  return 'simulated';
}

export function hasRealGatewayCredentials(): boolean {
  const publicKey = String(process.env.SWAY_PAYMENT_PUBLIC_KEY || '').trim();
  const secretKey = String(process.env.SWAY_PAYMENT_SECRET_KEY || '').trim();
  return Boolean(publicKey && secretKey);
}

export function paymentGatewaySummary() {
  const provider = activePaymentProvider();
  return {
    provider,
    realGatewayReady: provider !== 'simulated' && provider !== 'unconfigured' && hasRealGatewayCredentials(),
    webhookSecretConfigured: Boolean(String(process.env.SWAY_PAYMENT_WEBHOOK_SECRET || '').trim()),
  };
}

/**
 * Validates a payment intent BEFORE any tokens or membership are fulfilled.
 * - Production without a real gateway (unless SWAY_ALLOW_SIMULATED_PAYMENTS=1): rejects with 503; zero credits delivered.
 * - Real gateway (wompi | payu | stripe): requires credentials and returns status='pending' until the webhook confirms 'confirmed'/'paid'.
 * - Simulated (dev or staging with SWAY_ALLOW_SIMULATED_PAYMENTS=1): confirms immediately unless simulateFail is set.
 */
export function validatePaymentIntent(input: PaymentIntentInput): PaymentValidationResult {
  const provider = activePaymentProvider();
  const hasValidAmount =
    (Number.isFinite(input.amountUsd) && input.amountUsd > 0) ||
    (Number.isFinite(input.amountCop) && input.amountCop > 0);

  if (!Number.isInteger(input.userId) || input.userId <= 0 || !hasValidAmount) {
    return {
      ok: false,
      status: 'failed',
      provider,
      providerRef: '',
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
      reason: 'El pago no pudo ser validado por la pasarela. No se acreditaron tokens ni membresía.',
      httpStatus: 402,
    };
  }

  if (REAL_PROVIDERS.has(provider)) {
    if (!hasRealGatewayCredentials()) {
      return {
        ok: false,
        status: 'failed',
        provider,
        providerRef: '',
        reason: `La pasarela ${provider.toUpperCase()} no tiene credenciales completas (SWAY_PAYMENT_PUBLIC_KEY / SWAY_PAYMENT_SECRET_KEY). No se acreditaron tokens ni membresía.`,
        httpStatus: 503,
      };
    }

    // Real gateways NEVER credit tokens or membership synchronously on checkout creation.
    // The payment stays 'pending' until POST /api/sway/payments/webhook verifies signature and confirms 'paid'/'confirmed'.
    const providerRef =
      token.length >= 6
        ? token.slice(0, 120)
        : `${provider}_${input.kind}_${input.paymentId}_${Date.now()}_${randomBytes(4).toString('hex')}`;

    return {
      ok: true,
      status: 'pending',
      provider,
      providerRef,
      httpStatus: 202,
    };
  }

  // Simulated mode (development, or staging with SWAY_ALLOW_SIMULATED_PAYMENTS=1).
  return {
    ok: true,
    status: 'confirmed',
    provider: 'simulated',
    providerRef: `sim_${input.kind}_${input.paymentId}_${Date.now()}_${randomBytes(4).toString('hex')}`,
    httpStatus: 200,
  };
}

/**
 * Constant-time HMAC-SHA256 webhook signature verifier.
 * Accepts raw hex or prefixed signatures (e.g. `sha256=<hex>`).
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
  const active = activePaymentProvider();
  const provider: PaymentProviderKind =
    active === 'wompi' || active === 'payu' || active === 'stripe' ? active : 'wompi';

  // Wompi format: { event: 'transaction.updated', data: { transaction: { reference, id, status } } }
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

  const rawStatus = String(
    body.status ||
      txObj?.status ||
      body.state_pol ||
      ''
  )
    .trim()
    .toLowerCase();

  const confirmedStates = new Set(['confirmed', 'paid', 'approved', 'succeeded', 'complete', 'completed', '4']);
  const failedStates = new Set(['failed', 'declined', 'voided', 'error', 'canceled', 'cancelled', 'expired', '6', '5']);

  let status: 'confirmed' | 'failed' | 'ignored' = 'ignored';
  if (confirmedStates.has(rawStatus)) status = 'confirmed';
  else if (failedStates.has(rawStatus)) status = 'failed';

  return { paymentId, providerRef: providerRef || undefined, status, rawStatus, provider };
}
