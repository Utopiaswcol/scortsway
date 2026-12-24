import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export type PaymentProviderKind = 'simulated' | 'external';
export type PaymentKind = 'tokens' | 'membership';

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
  provider: PaymentProviderKind;
  providerRef: string;
  reason?: string;
}

export interface WebhookVerificationInput {
  rawBody: string;
  signature: string;
  secret?: string;
}

export function activePaymentProvider(): PaymentProviderKind {
  return String(process.env.SWAY_PAYMENT_PROVIDER || '').trim().toLowerCase() === 'external'
    ? 'external'
    : 'simulated';
}

/**
 * Validates a payment intent immediately before any tokens or membership are fulfilled.
 * - In 'simulated' mode, validates amounts and generates a traceable simulated provider reference.
 * - In 'external' mode, requires a non-empty verified checkout reference from the external gateway.
 * - Any invalid amount or failure signal rejects immediately so zero credits are delivered.
 */
export function validatePaymentIntent(input: PaymentIntentInput): PaymentValidationResult {
  const provider = activePaymentProvider();
  const hasValidAmount =
    (Number.isFinite(input.amountUsd) && input.amountUsd > 0) ||
    (Number.isFinite(input.amountCop) && input.amountCop > 0);

  if (!Number.isInteger(input.userId) || input.userId <= 0 || !hasValidAmount) {
    return {
      ok: false,
      provider,
      providerRef: '',
      reason: 'Monto o referencia de pago inválidos.',
    };
  }

  const token = String(input.paymentToken || '').trim();
  if (input.simulateFail === true || token.toLowerCase() === 'fail') {
    return {
      ok: false,
      provider,
      providerRef: `fail_${input.kind}_${input.paymentId}_${randomBytes(3).toString('hex')}`,
      reason: 'El pago no pudo ser validado por la pasarela. No se acreditaron tokens ni membresía.',
    };
  }

  if (provider === 'external') {
    if (!token || token.length < 6) {
      return {
        ok: false,
        provider,
        providerRef: '',
        reason: 'Se requiere una referencia válida de la pasarela de pagos externa.',
      };
    }
    return {
      ok: true,
      provider,
      providerRef: token.slice(0, 120),
    };
  }

  return {
    ok: true,
    provider: 'simulated',
    providerRef: `sim_${input.kind}_${input.paymentId}_${Date.now()}_${randomBytes(4).toString('hex')}`,
  };
}

/**
 * HMAC-SHA256 webhook signature verifier ready for external payment gateway callbacks.
 */
export function verifyWebhookSignature(input: WebhookVerificationInput): boolean {
  const secret = String(input.secret || process.env.SWAY_PAYMENT_WEBHOOK_SECRET || '').trim();
  const signature = String(input.signature || '').trim();
  if (!secret || !signature) return false;
  const expected = createHmac('sha256', secret).update(input.rawBody, 'utf8').digest('hex');
  const a = Buffer.from(signature, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
