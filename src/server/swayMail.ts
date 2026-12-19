import nodemailer from 'nodemailer';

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

  const resendKey = String(process.env.RESEND_API_KEY || '').trim();
  const from =
    String(process.env.MAIL_FROM || process.env.SMTP_FROM || '').trim() ||
    'Scortsway <onboarding@resend.dev>';

  if (resendKey) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to: [to], subject, text }),
      });
      if (!response.ok) {
        const body = await response.text().catch(() => '');
        console.error('[sway-mail] Resend failed', response.status, body);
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
        to,
        subject,
        text,
      });
      return { ok: true };
    } catch (err) {
      console.error('[sway-mail] SMTP error', err);
      return { ok: false, reason: 'No pudimos enviar el correo. Intenta más tarde.' };
    }
  }

  // Dev fallback: log the code so recovery still works locally without SMTP.
  console.warn(`[sway-mail] Sin SMTP/Resend configurado. Recuperación para ${to}: código ${code}`);
  if (process.env.NODE_ENV === 'production') {
    return { ok: false, reason: 'El envío de correo no está configurado todavía.' };
  }
  return { ok: true };
}
