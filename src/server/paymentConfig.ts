import {
  CREATOR_USD_PER_TOKEN,
  MEMBERSHIP_DAYS,
  MEMBERSHIP_GIFT_TOKENS,
  MEMBERSHIP_MONTHLY_DAYS,
  MEMBERSHIP_MONTHLY_GIFT_TOKENS,
  MEMBERSHIP_MONTHLY_PRICE_COP,
  MEMBERSHIP_PRICE_COP,
  MIN_WITHDRAWAL_TOKENS,
  MIN_WITHDRAWAL_USD,
  PAYOUT_ETA_LABEL,
  USER_USD_PER_TOKEN,
  type MembershipPlan,
} from '../sway/services';

/**
 * Configuración centralizada del sistema de pagos y retiros de Scortsway.
 *
 * Economía obligatoria:
 * - Compra usuario:      $0.10 USD por token
 * - Pago acompañante:    $0.05 USD por token
 * - Comisión plataforma: $0.05 USD por token
 * - Mínimo retiro:       $45 USD (900 tokens)
 * - Cortes:              días 14 y último día de cada mes (2–5 días hábiles, sin retiros diarios)
 */
export const PAYMENT_ECONOMY = {
  userUsdPerToken: USER_USD_PER_TOKEN,
  creatorUsdPerToken: CREATOR_USD_PER_TOKEN,
  platformUsdPerToken: Number((USER_USD_PER_TOKEN - CREATOR_USD_PER_TOKEN).toFixed(2)),
  minWithdrawalUsd: MIN_WITHDRAWAL_USD,
  minWithdrawalTokens: MIN_WITHDRAWAL_TOKENS,
  cutoffRule: 'Días 14 y último día del mes',
  payoutEta: PAYOUT_ETA_LABEL,
} as const;

export type UsdtNetworkCurrency = 'usdttrc20' | 'usdterc20' | 'usdtbsc';
export type CardProviderKind = 'ccbill' | 'segpay';

export const SUPPORTED_USDT_CURRENCIES: ReadonlyArray<{
  code: UsdtNetworkCurrency;
  label: string;
  networkLabel: string;
  shortLabel: string;
}> = [
  { code: 'usdttrc20', label: 'USDT TRC20', networkLabel: 'Tron (TRC20)', shortLabel: 'TRC20' },
  { code: 'usdterc20', label: 'USDT ERC20', networkLabel: 'Ethereum (ERC20)', shortLabel: 'ERC20' },
  { code: 'usdtbsc', label: 'USDT BEP20', networkLabel: 'BNB Smart Chain (BEP20)', shortLabel: 'BEP20' },
];

function envInt(name: string, fallback: number, min = 0, max = 1000000): number {
  const raw = String(process.env[name] ?? '').trim();
  if (!raw) return fallback;
  const n = Math.round(Number(raw));
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return n;
}

function envFloat(name: string, fallback: number, min = 0.01, max = 100000): number {
  const raw = String(process.env[name] ?? '').trim();
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) return fallback;
  return Number(n.toFixed(2));
}

function envBool(name: string, fallback = false): boolean {
  const raw = String(process.env[name] ?? '').trim().toLowerCase();
  if (!raw) return fallback;
  return raw === '1' || raw === 'true' || raw === 'yes';
}

export function normalizeUsdtCurrency(raw?: unknown): UsdtNetworkCurrency {
  const clean = String(raw || '').trim().toLowerCase();
  if (clean === 'usdterc20' || clean === 'erc20') return 'usdterc20';
  if (clean === 'usdtbsc' || clean === 'bep20' || clean === 'bsc') return 'usdtbsc';
  return 'usdttrc20';
}

export function usdtNetworkLabel(code: string): string {
  const normalized = normalizeUsdtCurrency(code);
  return SUPPORTED_USDT_CURRENCIES.find((c) => c.code === normalized)?.networkLabel || 'Tron (TRC20)';
}

/** Descriptor discreto en extractos bancarios / comprobantes (sin mencionar contenido adulto). */
export function getBillingDescriptor(): string {
  const raw = String(process.env.SWAY_BILLING_DESCRIPTOR || 'SWAY DIGITAL SERVICES').trim();
  return (raw || 'SWAY DIGITAL SERVICES').slice(0, 48);
}

/** URL pública base para webhooks / IPN (Render o dominio propio). */
export function getPublicBaseUrl(): string {
  const raw = String(process.env.PUBLIC_BASE_URL || process.env.APP_URL || 'https://scortsway.com').trim();
  return raw.replace(/\/+$/, '');
}

/** Configuración de membresías + tokens de regalo configurables por variables de entorno. */
export function getMembershipConfig(plan: MembershipPlan) {
  if (plan === 'monthly') {
    return {
      plan: 'monthly' as const,
      label: '1 mes',
      days: envInt('SWAY_MEMBERSHIP_1M_DAYS', MEMBERSHIP_MONTHLY_DAYS, 1, 365),
      priceCop: envInt('SWAY_MEMBERSHIP_1M_PRICE_COP', MEMBERSHIP_MONTHLY_PRICE_COP, 1000, 10000000),
      priceUsd: envFloat('SWAY_MEMBERSHIP_1M_PRICE_USD', 2.5, 0.5, 1000),
      giftTokens: envInt('SWAY_MEMBERSHIP_1M_GIFT_TOKENS', MEMBERSHIP_MONTHLY_GIFT_TOKENS, 0, 50000),
    };
  }
  return {
    plan: 'semester' as const,
    label: '6 meses',
    days: envInt('SWAY_MEMBERSHIP_6M_DAYS', MEMBERSHIP_DAYS, 1, 730),
    priceCop: envInt('SWAY_MEMBERSHIP_6M_PRICE_COP', MEMBERSHIP_PRICE_COP, 1000, 10000000),
    priceUsd: envFloat('SWAY_MEMBERSHIP_6M_PRICE_USD', 15, 0.5, 1000),
    giftTokens: envInt('SWAY_MEMBERSHIP_6M_GIFT_TOKENS', MEMBERSHIP_GIFT_TOKENS, 0, 50000),
  };
}

/** Fase 1: NOWPayments (USDT internacional). */
export function getNowPaymentsConfig() {
  const apiKey = String(process.env.NOWPAYMENTS_API_KEY || '').trim();
  const ipnSecret = String(process.env.NOWPAYMENTS_IPN_SECRET || '').trim();
  const sandbox = envBool('NOWPAYMENTS_SANDBOX', false);
  const defaultCurrency = normalizeUsdtCurrency(process.env.NOWPAYMENTS_PAY_CURRENCY || 'usdttrc20');
  const baseUrl = sandbox
    ? 'https://api-sandbox.nowpayments.io/v1'
    : 'https://api.nowpayments.io/v1';
  const ipnCallbackUrl = `${getPublicBaseUrl()}/api/sway/payments/webhook/nowpayments`;

  return {
    apiKey,
    ipnSecret,
    sandbox,
    defaultCurrency,
    baseUrl,
    ipnCallbackUrl,
    configured: Boolean(apiKey),
    webhookConfigured: Boolean(ipnSecret),
  };
}

/** Fase 2: Tarjetas internacionales (CCBill / Segpay) — desactivado hasta CARD_PAYMENTS_ENABLED=1. */
export function getCardPaymentsConfig() {
  const enabled = envBool('CARD_PAYMENTS_ENABLED', false);
  const rawProvider = String(process.env.SWAY_CARD_PROVIDER || 'ccbill').trim().toLowerCase();
  const provider: CardProviderKind = rawProvider === 'segpay' ? 'segpay' : 'ccbill';
  return {
    enabled,
    provider,
    billingDescriptor: getBillingDescriptor(),
    ccbill: {
      clientAccnum: String(process.env.CCBILL_CLIENT_ACCNUM || '').trim(),
      clientSubacc: String(process.env.CCBILL_CLIENT_SUBACC || '').trim(),
      flexFormId: String(process.env.CCBILL_FLEX_FORM_ID || '').trim(),
      salt: String(process.env.CCBILL_SALT || '').trim(),
    },
    segpay: {
      packageId: String(process.env.SEGPAY_PACKAGE_ID || '').trim(),
      merchantId: String(process.env.SEGPAY_MERCHANT_ID || '').trim(),
      webhookSecret: String(process.env.SEGPAY_WEBHOOK_SECRET || '').trim(),
    },
  };
}

/** Fase 2: Retiros automáticos con Pandablue — desactivado hasta PAYOUT_AUTO_ENABLED=1. */
export function getPayoutConfig() {
  const autoEnabled = envBool('PAYOUT_AUTO_ENABLED', false);
  const pandablueApiKey = String(process.env.PANDABLUE_API_KEY || '').trim();
  const pandablueSecret = String(process.env.PANDABLUE_SECRET || '').trim();
  const pandablueBaseUrl = String(process.env.PANDABLUE_BASE_URL || 'https://api.pandablue.io').trim().replace(/\/+$/, '');
  const pandablueWebhookSecret = String(process.env.PANDABLUE_WEBHOOK_SECRET || '').trim();

  return {
    autoEnabled,
    mode: autoEnabled && Boolean(pandablueApiKey && pandablueSecret) ? ('pandablue' as const) : ('manual' as const),
    pandablue: {
      apiKey: pandablueApiKey,
      secret: pandablueSecret,
      baseUrl: pandablueBaseUrl,
      webhookSecret: pandablueWebhookSecret,
      configured: Boolean(pandablueApiKey && pandablueSecret),
    },
  };
}

/** Resumen seguro para el cliente (nunca expone claves privadas ni secretos). */
export function getPublicPaymentConfig() {
  const nowp = getNowPaymentsConfig();
  const card = getCardPaymentsConfig();
  const payout = getPayoutConfig();
  return {
    economy: PAYMENT_ECONOMY,
    billingDescriptor: getBillingDescriptor(),
    usdt: {
      defaultCurrency: nowp.defaultCurrency,
      currencies: SUPPORTED_USDT_CURRENCIES,
      sandbox: nowp.sandbox,
      configured: nowp.configured,
    },
    card: {
      enabled: card.enabled,
      provider: card.provider,
    },
    payout: {
      mode: payout.mode,
      autoEnabled: payout.autoEnabled,
    },
    memberships: {
      monthly: getMembershipConfig('monthly'),
      semester: getMembershipConfig('semester'),
    },
  };
}
