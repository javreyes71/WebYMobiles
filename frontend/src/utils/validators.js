// Limpia y extrae exclusivamente dígitos y letra K (máximo 9 caracteres alfanuméricos)
export const cleanRUT = (value) => {
  if (!value || typeof value !== 'string') return '';
  return value.replace(/[^0-9kK]/g, '').toUpperCase().slice(0, 9);
};

// Valida un RUT chileno mediante algoritmo Módulo 11 (ej: 12.345.678-5 o 12345678-5)
export const validateRUT = (rut) => {
  if (!rut || typeof rut !== 'string') return false;

  const cleanRut = cleanRUT(rut);
  if (cleanRut.length < 7 || cleanRut.length > 9) return false;

  const body = cleanRut.slice(0, -1);
  const dv = cleanRut.slice(-1);

  if (!/^\d+$/.test(body)) return false;

  let sum = 0;
  let multiple = 2;

  for (let i = 1; i <= body.length; i++) {
    const index = multiple * Number(body.charAt(body.length - i));
    sum += index;
    multiple = multiple < 7 ? multiple + 1 : 2;
  }

  const expectedDv = 11 - (sum % 11);
  const computedDv =
    expectedDv === 11 ? '0' : expectedDv === 10 ? 'K' : expectedDv.toString();

  return dv === computedDv;
};

// Formatea un RUT chileno en tiempo real: máximo 9 dígitos, guion y puntos se generan solos
export const formatRUT = (value) => {
  if (!value) return '';
  const clean = cleanRUT(String(value));
  if (clean.length <= 1) return clean;

  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${formattedBody}-${dv}`;
};

// Previene escribir caracteres que no sean dígitos ni letra K en campos RUT
export const handleRutKeyDown = (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const controlKeys = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Tab', 'Enter', 'Home', 'End'];
  if (controlKeys.includes(e.key)) return;

  if (!/^[0-9kK]$/.test(e.key)) {
    e.preventDefault();
  }
};

// Normaliza un RUT para comparaciones de duplicados/login (ej: 12.345.678-K -> 12345678K)
export const normalizeRUT = (rut) => {
  if (!rut || typeof rut !== 'string') return '';
  return rut.replace(/[^0-9kK]/g, '').toUpperCase();
};

// Valida formato estándar de correo electrónico y bloquea typos frecuentes de TLD
const EMAIL_TYPO_TLDS = new Set(['con', 'cm', 'comm', 'cmo', 'xom', 'lcl', 'vom', 'nett', 'orgg']);

export const validateEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  const clean = email.trim().toLowerCase();
  if (!clean || clean.length > EMAIL_MAX_LENGTH || clean.includes('..')) return false;
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(clean)) return false;

  const [localPart, domain] = clean.split('@');
  if (!localPart || !domain || localPart.startsWith('.') || localPart.endsWith('.')) return false;

  const labels = domain.split('.');
  if (labels.some((label) => !label || label.startsWith('-') || label.endsWith('-'))) return false;

  return !EMAIL_TYPO_TLDS.has(labels[labels.length - 1]);
};

// Nombre y Apellido: solo letras (incluidas tildes y ñ) y espacios, entre 2 y 30 caracteres cada uno
export const PERSON_NAME_RULES = {
  minLength: 2,
  maxLength: 30,
};

export const EMAIL_MAX_LENGTH = 100;
export const PASSWORD_RULES = { minLength: 8, maxLength: 64 };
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
  if (clean.length < PERSON_NAME_RULES.minLength || clean.length > PERSON_NAME_RULES.maxLength) {
    return false;
  }
  return /^[\p{L}\s]+$/u.test(clean);
};

// Teléfono móvil chileno (+56 fijo en UI): solo dígitos, máximo 9 dígitos locales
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

// Obtiene iniciales para Avatar (ej: "Juan Pérez" -> "JP")
export const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'U';
  const names = name.trim().split(/\s+/).filter(Boolean);
  if (names.length >= 2) {
    return (names[0][0] + names[names.length - 1][0]).toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase() || 'U';
};

// Formatea valores numéricos a pesos chilenos CLP (ej: 63990 -> "$63.990")
export const formatCurrency = (amount) => {
  const num = Number(amount);
  if (Number.isNaN(num)) return '$0';
  return `$${Math.round(num).toLocaleString('es-CL')}`;
};
