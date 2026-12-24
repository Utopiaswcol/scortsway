import { createHmac, timingSafeEqual } from 'node:crypto';
import { getPayoutConfig, PAYMENT_ECONOMY } from './paymentConfig';

export type PayoutStatus = 'pending' | 'approved' | 'paid' | 'rejected';

export interface PayoutDestination {
  method: string;
  account: string;
  countryCode?: string;
  holderName?: string;
}

export interface PayoutBatchItem {
  withdrawalId: number;
  creatorId: number;
  creatorAlias: string;
  tokens: number;
  amountUsd: number;
  destination: PayoutDestination;
}

export interface PayoutBatchResult {
  ok: boolean;
  mode: 'manual' | 'pandablue';
  batchRef: string;
  acceptedCount: number;
  reason?: string;
  raw?: unknown;
}

export interface ParsedPayoutWebhook {
  withdrawalId?: number;
  batchRef?: string;
  providerPayoutId?: string;
  status: PayoutStatus | 'ignored';
  rawStatus: string;
  note?: string;
}

export interface PayoutProvider {
  readonly mode: 'manual' | 'pandablue';
  validateDestination(dest: PayoutDestination): { ok: boolean; error?: string };
  submitBatch(items: PayoutBatchItem[]): Promise<PayoutBatchResult>;
  verifyWebhook(rawBody: string, signature: string): boolean;
  parseWebhook(body: Record<string, unknown>): ParsedPayoutWebhook;
}

const ALLOWED_METHODS = new Set(['Nequi', 'Daviplata', 'Bancolombia', 'PayPal', 'Cuenta bancaria', 'USDT TRC20']);

function validateCommonDestination(dest: PayoutDestination): { ok: boolean; error?: string } {
  const method = String(dest.method || '').trim();
  const account = String(dest.account || '').trim();
  if (!method || !ALLOWED_METHODS.has(method)) {
    return { ok: false, error: 'Selecciona un método de retiro válido.' };
  }
  if (account.length < 4 || account.length > 120) {
    return { ok: false, error: 'Escribe el número, correo o dirección válida de tu cuenta de retiro.' };
  }
  return { ok: true };
}

/**
 * Fase 1 funcional: Retiros manuales.
 * La acompañante solicita en fecha de corte (14 y último día del mes, mínimo $45 USD / 900 tokens)
 * y el equipo revisa, aprueba y marca como pagado/rechazado desde Super Admin.
 */
export class ManualPayoutProvider implements PayoutProvider {
  readonly mode = 'manual' as const;

  validateDestination(dest: PayoutDestination) {
    return validateCommonDestination(dest);
  }

  async submitBatch(items: PayoutBatchItem[]): Promise<PayoutBatchResult> {
    for (const item of items) {
      if (item.amountUsd < PAYMENT_ECONOMY.minWithdrawalUsd) {
        return {
          ok: false,
          mode: 'manual',
          batchRef: '',
          acceptedCount: 0,
          reason: `El retiro #${item.withdrawalId} está por debajo del mínimo de $${PAYMENT_ECONOMY.minWithdrawalUsd} USD.`,
        };
      }
      const check = this.validateDestination(item.destination);
      if (!check.ok) {
        return {
          ok: false,
          mode: 'manual',
          batchRef: '',
          acceptedCount: 0,
          reason: check.error,
        };
      }
    }
    return {
      ok: true,
      mode: 'manual',
      batchRef: `manual_batch_${Date.now()}`,
      acceptedCount: items.length,
    };
  }

  verifyWebhook(_rawBody: string, _signature: string): boolean {
    return false;
  }

  parseWebhook(body: Record<string, unknown>): ParsedPayoutWebhook {
    return {
      status: 'ignored',
      rawStatus: String(body.status || ''),
    };
  }
}

/**
 * Fase 2 preparada: Pandablue (dispersiones internacionales automatizadas a acompañantes).
 * Permanece inactivo hasta configurar PAYOUT_AUTO_ENABLED=1 + PANDABLUE_API_KEY + PANDABLUE_SECRET.
 */
export class PandabluePayoutProvider implements PayoutProvider {
  readonly mode = 'pandablue' as const;

  validateDestination(dest: PayoutDestination) {
    return validateCommonDestination(dest);
  }

  async submitBatch(items: PayoutBatchItem[]): Promise<PayoutBatchResult> {
    const cfg = getPayoutConfig();
    if (!cfg.autoEnabled || !cfg.pandablue.configured) {
      return {
        ok: false,
        mode: 'pandablue',
        batchRef: '',
        acceptedCount: 0,
        reason: 'Pandablue (Fase 2) no está activado. Configura PAYOUT_AUTO_ENABLED=1 y credenciales PANDABLUE_*.',
      };
    }

    for (const item of items) {
      if (item.amountUsd < PAYMENT_ECONOMY.minWithdrawalUsd) {
        return {
          ok: false,
          mode: 'pandablue',
          batchRef: '',
          acceptedCount: 0,
          reason: `El retiro #${item.withdrawalId} es menor al mínimo obligatorio de $${PAYMENT_ECONOMY.minWithdrawalUsd} USD.`,
        };
      }
      const check = this.validateDestination(item.destination);
      if (!check.ok) {
        return {
          ok: false,
          mode: 'pandablue',
          batchRef: '',
          acceptedCount: 0,
          reason: check.error,
        };
      }
    }

    const payload = {
      batchReference: `sway_pb_${Date.now()}`,
      currency: 'USD',
      payouts: items.map((item) => ({
        externalId: `sway_w_${item.withdrawalId}`,
        recipientId: String(item.creatorId),
        recipientName: item.creatorAlias,
        amount: Number(item.amountUsd.toFixed(2)),
        currency: 'USD',
        method: item.destination.method,
        account: item.destination.account,
        countryCode: item.destination.countryCode || 'CO',
      })),
    };

    const bodyText = JSON.stringify(payload);
    const signature = createHmac('sha256', cfg.pandablue.secret).update(bodyText, 'utf8').digest('hex');

    try {
      const response = await fetch(`${cfg.pandablue.baseUrl}/v1/payouts/batches`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${cfg.pandablue.apiKey}`,
          'X-Pandablue-Signature': signature,
        },
        body: bodyText,
      });
      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) {
        return {
          ok: false,
          mode: 'pandablue',
          batchRef: payload.batchReference,
          acceptedCount: 0,
          reason: String(data.message || data.error || `Pandablue respondió HTTP ${response.status}`),
          raw: data,
        };
      }
      return {
        ok: true,
        mode: 'pandablue',
        batchRef: String(data.batchId || data.id || payload.batchReference),
        acceptedCount: items.length,
        raw: data,
      };
    } catch (err) {
      return {
        ok: false,
        mode: 'pandablue',
        batchRef: payload.batchReference,
        acceptedCount: 0,
        reason: err instanceof Error ? err.message : 'Error de red comunicando con Pandablue.',
      };
    }
  }

  verifyWebhook(rawBody: string, signature: string): boolean {
    const cfg = getPayoutConfig();
    const secret = cfg.pandablue.webhookSecret || cfg.pandablue.secret;
    const rawSig = String(signature || '').replace(/^sha256=/i, '').trim().toLowerCase();
    if (!secret || !rawSig || !rawBody) return false;
    const expected = createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex').toLowerCase();
    const a = Buffer.from(rawSig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  parseWebhook(body: Record<string, unknown>): ParsedPayoutWebhook {
    const externalId = String(body.externalId || body.external_id || body.reference || '').trim();
    const match = externalId.match(/(\d+)$/);
    const rawId = Number(body.withdrawalId ?? (match ? match[1] : NaN));
    const withdrawalId = Number.isInteger(rawId) && rawId > 0 ? rawId : undefined;
    const rawStatus = String(body.status || '').trim().toLowerCase();

    let status: PayoutStatus | 'ignored' = 'ignored';
    if (rawStatus === 'paid' || rawStatus === 'completed' || rawStatus === 'settled') status = 'paid';
    else if (rawStatus === 'approved' || rawStatus === 'processing') status = 'approved';
    else if (rawStatus === 'rejected' || rawStatus === 'failed' || rawStatus === 'returned' || rawStatus === 'cancelled') status = 'rejected';
    else if (rawStatus === 'pending') status = 'pending';

    return {
      withdrawalId,
      batchRef: String(body.batchId || body.batch_id || '').trim() || undefined,
      providerPayoutId: String(body.payoutId || body.id || '').trim() || undefined,
      status,
      rawStatus,
      note: String(body.reason || body.message || '').trim().slice(0, 200) || undefined,
    };
  }
}

export function getActivePayoutProvider(): PayoutProvider {
  const cfg = getPayoutConfig();
  if (cfg.mode === 'pandablue') {
    return new PandabluePayoutProvider();
  }
  return new ManualPayoutProvider();
}
