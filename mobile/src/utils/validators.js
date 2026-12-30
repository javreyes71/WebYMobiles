// Validadores de Vento adaptados para React Native
// Incluye las reglas QA de "Errores comunes de validación en React Native"

export const cleanRUT = (value) => {
  if (!value || typeof value !== 'string') return '';
  // No se recorta en silencio: una entrada demasiado larga se rechaza al validar.
  return value.replace(/[^0-9kK]/g, '').toUpperCase();
};

// Valida RUT chileno con algoritmo Módulo 11 (acepta puntos, guion o k minúscula)
// Se exige el mismo rango que el servidor (RutValidator): 8 o 9 caracteres alfanuméricos.
export const validateRUT = (rut) => {
  if (!rut || typeof rut !== 'string') return false;

  const clean = cleanRUT(rut);
  if (clean.length < 8 || clean.length > 9) return false;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);

  if (!/^\d+$/.test(body)) return false;

  let sum = 0;
  let multiple = 2;

  for (let i = 1; i <= body.length; i++) {
    sum += multiple * Number(body.charAt(body.length - i));
    multiple = multiple < 7 ? multiple + 1 : 2;
  }

  const expectedDv = 11 - (sum % 11);
  const computedDv =
    expectedDv === 11 ? '0' : expectedDv === 10 ? 'K' : expectedDv.toString();

  return dv === computedDv;
};

export const formatRUT = (value) => {
  if (!value) return '';
  // Limita la entrada visual a 9 caracteres alfanuméricos (máximo de un RUT chileno: 12.345.678-5)
  const clean = cleanRUT(String(value)).slice(0, 9);
  if (clean.length <= 1) return clean;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${formattedBody}-${dv}`;
};

export const normalizeRUT = (rut) => {
  if (!rut || typeof rut !== 'string') return '';
  return rut.replace(/[^0-9kK]/g, '').toUpperCase();
};

// Correo: limpia espacios del autocorrector y acepta "+" y mayúsculas
export const normalizeEmail = (email) => {
  if (!email || typeof email !== 'string') return '';
  return email.trim().toLowerCase();
};

// Dominios mal escritos frecuentes que el usuario suele querer corregir antes de registrar
const EMAIL_TYPO_TLDS = new Set(['con', 'cm', 'comm', 'cmo', 'xom', 'lcl', 'vom', 'nett', 'orgg']);

export const validateEmail = (email) => {
  const clean = normalizeEmail(email);
  if (!clean || clean.length > EMAIL_MAX_LENGTH) return false;
  if (clean.includes('..')) return false;
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(clean)) return false;

  const [localPart, domain] = clean.split('@');
  if (!localPart || !domain) return false;
  if (localPart.startsWith('.') || localPart.endsWith('.')) return false;

  const labels = domain.split('.');
  if (labels.some((label) => !label || label.startsWith('-') || label.endsWith('-'))) return false;

  const tld = labels[labels.length - 1];
  if (EMAIL_TYPO_TLDS.has(tld)) return false;

  return true;
};

// Nombre y Apellido: solo letras (incluidas tildes y ñ) y espacios, entre 2 y 30 caracteres cada uno
export const PERSON_NAME_RULES = {
  minLength: 2,
  maxLength: 30,
};

export const FULL_NAME_MAX_LENGTH = 61; // 30 (nombre) + 1 (espacio) + 30 (apellido)

export const EMAIL_MAX_LENGTH = 100;

export const PHONE_LOCAL_LENGTH = 9;

export const cleanDisplayText = (value) => {
  if (!value || typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ');
};

export const sanitizePersonNameInput = (value) => {
  if (!value || typeof value !== 'string') return '';
  return value.replace(/[^\p{L}\s]/gu, '').slice(0, PERSON_NAME_RULES.maxLength);
};

export const containsEmoji = (value) => {
  if (!value || typeof value !== 'string') return false;
  return /\p{Extended_Pictographic}/u.test(value);
};

export const validatePersonName = (name) => {
  const clean = cleanDisplayText(name);
  if (clean.length < PERSON_NAME_RULES.minLength) return false;
  if (clean.length > PERSON_NAME_RULES.maxLength) return false;
  return /^[\p{L}\s]+$/u.test(clean);
};

// Teléfono chileno (+56 fijo en UI): solo dígitos, máximo 9 dígitos locales (9XXXXXXXX)
export const sanitizeChilePhoneDigits = (value) => {
  if (!value || typeof value !== 'string') return '';
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('56') && digits.length > PHONE_LOCAL_LENGTH) {
    digits = digits.slice(2);
  }
  return digits.slice(0, PHONE_LOCAL_LENGTH);
};

export const formatChilePhoneLocal = (value) => {
  const digits = sanitizeChilePhoneDigits(value);
  if (digits.length <= 1) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 1)} ${digits.slice(1)}`;
  return `${digits.slice(0, 1)} ${digits.slice(1, 5)} ${digits.slice(5)}`;
};

export const validateChilePhone = (phone) => {
  if (!phone || typeof phone !== 'string') return false;
  const digits = sanitizeChilePhoneDigits(phone);
  return digits.length === PHONE_LOCAL_LENGTH && digits.startsWith('9');
};

export const normalizeChilePhone = (phone) => {
  const digits = sanitizeChilePhoneDigits(phone);
  if (digits.length === PHONE_LOCAL_LENGTH && digits.startsWith('9')) {
    return `56${digits}`;
  }
  return digits;
};

// Contraseña: NO hace trim() en silencio, permite espacios, símbolos, ñ, tildes y mínimo 8 / máximo 64
export const PASSWORD_RULES = {
  minLength: 8,
  maxLength: 64,
};

export const validatePassword = (password) => {
  if (typeof password !== 'string') return 'Ingresa una contraseña.';
  if (password.length === 0) return 'Ingresa una contraseña.';
  if (password.length < PASSWORD_RULES.minLength) {
    return `Usa al menos ${PASSWORD_RULES.minLength} caracteres. Puedes incluir espacios y símbolos.`;
  }
  if (password.length > PASSWORD_RULES.maxLength) {
    return `La contraseña no puede superar los ${PASSWORD_RULES.maxLength} caracteres.`;
  }
  return null;
};

// Formatea CLP (ej: 63990 -> "$63.990")
export const formatCurrency = (amount) => {
  const num = Number(amount);
  if (Number.isNaN(num)) return '$0';
  return `$${Math.round(num).toLocaleString('es-CL')}`;
};

export const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'U';
  const names = name.trim().split(/\s+/).filter(Boolean);
  if (names.length >= 2) {
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'U';
};
