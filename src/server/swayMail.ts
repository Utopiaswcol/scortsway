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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Sends the automatic account-created confirmation + 6-digit verification email.
 * NEVER includes the user's plain-text password.
 */
export async function sendAccountCreatedVerificationEmail({
  to,
  nick,
  code,
}: {
  to: string;
  nick: string;
  code: string;
}): Promise<{ ok: boolean; reason?: string }> {
  const cleanNick = String(nick || '').trim() || 'Usuario';
  const cleanTo = String(to || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim();
  const subject = 'Tu cuenta en Scortsway fue creada';
  const text = [
    `Hola ${cleanNick},`,
    '',
    'Tu cuenta en Scortsway fue creada correctamente.',
    '',
    'Datos de acceso:',
    `Nick: ${cleanNick}`,
    `Correo: ${cleanTo}`,
    'Contraseña: La que definiste en la app',
    '',
    'Para verificar tu correo, usa este código:',
    cleanCode,
    '',
    'El código expira en 30 minutos.',
  ].join('\n');

  const html = `<!doctype html>
<html lang="es">
  <body style="margin:0;padding:24px;background:#0e0c0a;color:#f3ebe3;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:480px;margin:0 auto;background:#16120f;border:1px solid rgba(193,122,74,0.35);border-radius:12px;padding:28px;">
      <p style="margin:0 0 16px;font-size:18px;font-weight:600;color:#f6dcc4;">Hola ${escapeHtml(cleanNick)},</p>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.5;color:#f3ebe3;">Tu cuenta en Scortsway fue creada correctamente.</p>
      <div style="margin:0 0 20px;padding:14px 16px;background:#1d1713;border:1px solid rgba(176,148,122,0.22);border-radius:8px;font-size:14px;line-height:1.6;color:#e8d8c8;">
        <div style="font-weight:600;color:#f0c9a6;margin-bottom:6px;">Datos de acceso:</div>
        <div><strong>Nick:</strong> ${escapeHtml(cleanNick)}</div>
        <div><strong>Correo:</strong> ${escapeHtml(cleanTo)}</div>
        <div><strong>Contraseña:</strong> La que definiste en la app</div>
      </div>
      <p style="margin:0 0 10px;font-size:15px;color:#f3ebe3;">Para verificar tu correo, usa este código:</p>
      <div style="margin:0 0 16px;padding:14px;text-align:center;background:#0e0c0a;border:1px solid rgba(193,122,74,0.55);border-radius:8px;font-size:28px;font-weight:700;letter-spacing:8px;color:#f6dcc4;">
        ${escapeHtml(cleanCode)}
      </div>
      <p style="margin:0;font-size:13px;color:#cbb8a3;">El código expira en 30 minutos.</p>
    </div>
  </body>
</html>`;

  const status = getMailStatus();
  if (!status.configured && process.env.NODE_ENV !== 'production') {
    console.warn(`[sway-mail] [DEV] Verificación de cuenta para ${cleanTo} (${cleanNick}): código ${cleanCode}`);
    return { ok: true };
  }
  return sendEmail({ to: cleanTo, subject, text, html });
}
