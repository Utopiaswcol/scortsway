export type WhatsappProviderKind = 'meta' | 'twilio' | 'manual';

export interface WhatsappSendResult {
  ok: boolean;
  provider: WhatsappProviderKind;
  mode: 'otp_sent' | 'manual_review' | 'dev_code';
  reason?: string;
}

export function activeWhatsappProvider(): WhatsappProviderKind {
  const explicit = String(process.env.WHATSAPP_PROVIDER || '').trim().toLowerCase();
  const hasMeta = Boolean(
    String(process.env.WHATSAPP_META_TOKEN || '').trim() &&
      String(process.env.WHATSAPP_META_PHONE_ID || '').trim()
  );
  const hasTwilio = Boolean(
    String(process.env.TWILIO_ACCOUNT_SID || '').trim() &&
      String(process.env.TWILIO_AUTH_TOKEN || '').trim() &&
      String(process.env.TWILIO_WHATSAPP_FROM || '').trim()
  );

  if (explicit === 'meta') return hasMeta ? 'meta' : 'manual';
  if (explicit === 'twilio') return hasTwilio ? 'twilio' : 'manual';
  if (explicit === 'manual') return 'manual';
  if (hasMeta) return 'meta';
  if (hasTwilio) return 'twilio';
  return 'manual';
}

/**
 * Sends a 6-digit WhatsApp verification OTP via Meta Cloud API or Twilio.
 * When no real provider is configured:
 * - In production (unless SWAY_WA_DEV_CODES=1): returns mode='manual_review' without exposing fake OTPs.
 * - In development: logs the OTP locally and returns mode='dev_code'.
 */
export async function sendWhatsappVerificationCode(
  phoneDigits: string,
  code: string
): Promise<WhatsappSendResult> {
  const provider = activeWhatsappProvider();

  if (provider === 'meta') {
    const token = String(process.env.WHATSAPP_META_TOKEN || '').trim();
    const phoneId = String(process.env.WHATSAPP_META_PHONE_ID || '').trim();
    const template = String(process.env.WHATSAPP_META_TEMPLATE || '').trim();
    const payload = template
      ? {
          messaging_product: 'whatsapp',
          to: phoneDigits,
          type: 'template',
          template: {
            name: template,
            language: { code: 'es' },
            components: [
              { type: 'body', parameters: [{ type: 'text', text: code }] },
            ],
          },
        }
      : {
          messaging_product: 'whatsapp',
          to: phoneDigits,
          type: 'text',
          text: {
            body: `Tu código de verificación en Scortsway es: ${code}. Válido por 10 minutos.`,
          },
        };

    try {
      const response = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(phoneId)}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = await response.text().catch(() => '');
        console.error('[sway-wa] Meta Cloud API failed', response.status, body.slice(0, 300));
        return {
          ok: false,
          provider: 'meta',
          mode: 'otp_sent',
          reason: 'No pudimos enviar el código por WhatsApp. Intenta en unos minutos.',
        };
      }
      return { ok: true, provider: 'meta', mode: 'otp_sent' };
    } catch (err) {
      console.error('[sway-wa] Meta Cloud API error', err);
      return {
        ok: false,
        provider: 'meta',
        mode: 'otp_sent',
        reason: 'No pudimos conectar con el servicio de WhatsApp.',
      };
    }
  }

  if (provider === 'twilio') {
    const sid = String(process.env.TWILIO_ACCOUNT_SID || '').trim();
    const authToken = String(process.env.TWILIO_AUTH_TOKEN || '').trim();
    const from = String(process.env.TWILIO_WHATSAPP_FROM || '').trim();
    const form = new URLSearchParams({
      From: from.startsWith('whatsapp:') ? from : `whatsapp:${from}`,
      To: `whatsapp:+${phoneDigits}`,
      Body: `Tu código de verificación en Scortsway es: ${code}. Válido por 10 minutos.`,
    });
    const authHeader = `Basic ${Buffer.from(`${sid}:${authToken}`).toString('base64')}`;

    try {
      const response = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: authHeader,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        }
      );
      if (!response.ok) {
        const body = await response.text().catch(() => '');
        console.error('[sway-wa] Twilio WhatsApp failed', response.status, body.slice(0, 300));
        return {
          ok: false,
          provider: 'twilio',
          mode: 'otp_sent',
          reason: 'No pudimos enviar el código por WhatsApp. Intenta en unos minutos.',
        };
      }
      return { ok: true, provider: 'twilio', mode: 'otp_sent' };
    } catch (err) {
      console.error('[sway-wa] Twilio error', err);
      return {
        ok: false,
        provider: 'twilio',
        mode: 'otp_sent',
        reason: 'No pudimos conectar con el servicio de WhatsApp.',
      };
    }
  }

  // No real WhatsApp provider configured.
  const allowDevCodes = process.env.NODE_ENV !== 'production' || process.env.SWAY_WA_DEV_CODES === '1';
  if (allowDevCodes) {
    console.log(`[whatsapp-code] +${phoneDigits} · código ${code}`);
    return { ok: true, provider: 'manual', mode: 'dev_code' };
  }

  return { ok: true, provider: 'manual', mode: 'manual_review' };
}
