import nodemailer from 'nodemailer';

export interface MailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export function getMailStatus(): { configured: boolean; provider: 'resend' | 'smtp' | 'none' } {
  if (String(process.env.RESEND_API_KEY || '').trim()) {
    return { configured: true, provider: 'resend' };
  }
  if (
    String(process.env.SMTP_HOST || '').trim() &&
    String(process.env.SMTP_USER || '').trim() &&
    String(process.env.SMTP_PASS || '').trim()
  ) {
    return { configured: true, provider: 'smtp' };
  }
  return { configured: false, provider: 'none' };
}

/**
 * Sends a transactional email using Resend (preferred) or SMTP (nodemailer),
 * with a clean console fallback in development.
 */
export async function sendEmail(payload: MailPayload): Promise<{ ok: boolean; reason?: string }> {
  const resendKey = String(process.env.RESEND_API_KEY || '').trim();
  const from =
    String(process.env.MAIL_FROM || process.env.SMTP_FROM || '').trim() ||
    (resendKey ? 'Scortsway <onboarding@resend.dev>' : 'Scortsway <no-reply@scortsway.com>');

  if (resendKey) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [payload.to],
          subject: payload.subject,
          text: payload.text,
          ...(payload.html ? { html: payload.html } : {}),
        }),
      });
      if (!response.ok) {
        const body = await response.text().catch(() => '');
        console.error('[sway-mail] Resend failed', response.status, body.slice(0, 300));
        return { ok: false, reason: 'No pudimos enviar el correo. Intenta más tarde.' };
      }
      return { ok: true };
    } catch (err) {
      console.error('[sway-mail] Resend error', err);
      return { ok: false, reason: 'No pudimos enviar el correo. Intenta más tarde.' };
    }
  }

  const host = String(process.env.SMTP_HOST || '').trim();
  const user = String(process.env.SMTP_USER || '').trim();
  const pass = String(process.env.SMTP_PASS || '').trim();
  const port = Number(process.env.SMTP_PORT || 587);

  if (host && user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
      await transporter.sendMail({
        from: from.includes('@') ? from : `"Scortsway" <${user}>`,
        to: payload.to,
        subject: payload.subject,
        text: payload.text,
        ...(payload.html ? { html: payload.html } : {}),
      });
      return { ok: true };
    } catch (err) {
      console.error('[sway-mail] SMTP error', err);
      return { ok: false, reason: 'No pudimos enviar el correo. Intenta más tarde.' };
    }
  }

  if (process.env.NODE_ENV === 'production') {
    console.warn(`[sway-mail] Producción sin RESEND_API_KEY ni SMTP configurado. Destinatario: ${payload.to}`);
    return { ok: false, reason: 'El envío de correo no está configurado todavía.' };
  }

  console.warn(`[sway-mail] [DEV] Sin SMTP/Resend configurado. Para=${payload.to} · Asunto="${payload.subject}"`);
  return { ok: true };
}

/** Send a plain-text recovery email. Returns true when a transport accepted the message. */
export async function sendRecoveryEmail(to: string, code: string): Promise<{ ok: boolean; reason?: string }> {
  const subject = 'Recuperar tu cuenta · Scortsway';
  const text = [
    'Recibimos una solicitud para recuperar tu cuenta en Scortsway.',
    '',
    `Tu código de recuperación es: ${code}`,
    '',
    'Es válido por 30 minutos. Si no pediste esto, ignora este correo.',
    '',
    '— Scortsway',
  ].join('\n');

  const status = getMailStatus();
  if (!status.configured && process.env.NODE_ENV !== 'production') {
    console.warn(`[sway-mail] [DEV] Recuperación para ${to}: código ${code}`);
    return { ok: true };
  }
  return sendEmail({ to, subject, text });
}
