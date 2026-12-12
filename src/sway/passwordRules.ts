export type PasswordStrength = 'débil' | 'media' | 'fuerte' | '';

export function validatePassword(password: string): { ok: boolean; message: string } {
  if (!password) return { ok: false, message: 'Elige una clave para continuar' };
  if (password.length < 8) return { ok: false, message: 'La clave necesita al menos 8 caracteres' };
  if (!/[A-ZÁÉÍÓÚÑ]/.test(password)) return { ok: false, message: 'Incluye al menos una mayúscula' };
  if (!/\d/.test(password)) return { ok: false, message: 'Incluye al menos un número' };
  return { ok: true, message: '' };
}

export function passwordStrength(password: string): PasswordStrength {
  if (!password) return '';
  const hasUpper = /[A-ZÁÉÍÓÚÑ]/.test(password);
  const hasLower = /[a-záéíóúñ]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]/.test(password);
  const longEnough = password.length >= 8;
  const richer = password.length >= 12;

  if (!longEnough || !hasUpper || !hasNumber) return 'débil';
  if (richer && hasLower && (hasSpecial || password.length >= 14)) return 'fuerte';
  if (password.length >= 10 && hasLower) return 'media';
  return 'media';
}
