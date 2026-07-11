/**
 * Shared client-side validators that mirror the constraints declared in
 * packages/shared/src/decorators/field-define.decorator.ts and the BE DTOs.
 * Use these helpers in form components to keep client validation aligned
 * with the backend ValidationPipe and avoid silent 400s.
 */

import { describePivaError, describeCfError, describeIbanError, describeCapError } from './validators-messages';

// --- Length / range constants ---
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const NAME_MIN = 2;
export const NAME_MAX = 50;
export const STUDIO_NAME_MIN = 2;
export const STUDIO_NAME_MAX = 100;
export const COMPANY_NAME_MIN = 2;
export const COMPANY_NAME_MAX = 150;
export const CONTACT_NAME_MIN = 2;
export const CONTACT_NAME_MAX = 100;
export const BUILDING_NAME_MIN = 2;
export const BUILDING_NAME_MAX = 100;
export const ASSEMBLY_TITLE_MAX = 200;
export const RESOLUTION_TITLE_MAX = 300;
export const CONVOCATION_TEXT_MAX = 3000;
export const MINUTES_TEXT_MAX = 3000;
export const MAINTENANCE_TITLE_MIN = 5;
export const MAINTENANCE_TITLE_MAX = 200;
export const MAINTENANCE_DESCRIPTION_MAX = 2000;
export const MAINTENANCE_NOTES_MAX = 1000;
export const TICKET_TITLE_MIN = 5;
export const TICKET_TITLE_MAX = 200;
export const TICKET_DESCRIPTION_MIN = 10;
export const TICKET_DESCRIPTION_MAX = 2000;
export const TICKET_MESSAGE_MAX = 5000;
export const COMMUNICATION_SUBJECT_MIN = 3;
export const COMMUNICATION_SUBJECT_MAX = 200;
export const COMMUNICATION_BODY_MIN = 10;
export const DOCUMENT_NAME_MAX = 200;
export const DOCUMENT_NOTES_MAX = 1000;
export const TRANSACTION_DESCRIPTION_MIN = 2;
export const TRANSACTION_DESCRIPTION_MAX = 500;
export const TRANSACTION_AMOUNT_MIN = 0.01;
export const CREDIT_NOTE_DESCRIPTION_MIN = 5;
export const CREDIT_NOTE_DESCRIPTION_MAX = 500;
export const BREACH_DESCRIPTION_MIN = 10;
export const BREACH_DESCRIPTION_MAX = 2000;
export const TOTP_LENGTH = 6;
export const BULK_CONDOMINI_MAX = 500;

// --- Regex (mirror packages/shared/src/decorators/field-define.decorator.ts) ---
export const PHONE_REGEX = /^\+?[\d\s-]{7,15}$/;
export const IBAN_REGEX = /^[A-Z]{2}\d{2}[A-Z\d]{11,30}$/;
export const PIVA_REGEX = /^\d{11}$/;
export const CF_REGEX = /^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/i;
export const CAP_REGEX = /^\d{5}$/;
export const TOTP_REGEX = /^\d{6}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const URL_REGEX = /^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i;

// --- HTML5 pattern strings (use in <input pattern={...}>) ---
export const PHONE_PATTERN = '\\+?[\\d\\s-]{7,15}';
export const IBAN_PATTERN = '[A-Z]{2}\\d{2}[A-Z\\d]{11,30}';
export const PIVA_PATTERN = '\\d{11}';
export const CF_PATTERN = '[A-Za-z]{6}\\d{2}[A-Za-z]\\d{2}[A-Za-z]\\d{3}[A-Za-z]';
export const CAP_PATTERN = '\\d{5}';
export const TOTP_PATTERN = '\\d{6}';

// --- Helpers ---
export const isValidEmail = (v: string): boolean => EMAIL_REGEX.test(v);
export const isValidPhone = (v: string): boolean => PHONE_REGEX.test(v);
export const isValidIban = (v: string): boolean => IBAN_REGEX.test(v);
export const isValidPiva = (v: string): boolean => PIVA_REGEX.test(v);
export const isValidCf = (v: string): boolean => CF_REGEX.test(v);
export const isValidCap = (v: string): boolean => CAP_REGEX.test(v);
export const isValidTotp = (v: string): boolean => TOTP_REGEX.test(v);
export const isValidUrl = (v: string): boolean => URL_REGEX.test(v);
export const isValidPassword = (v: string): boolean => v.length >= PASSWORD_MIN && v.length <= PASSWORD_MAX;

export function isInLengthRange(value: string, min: number, max?: number): boolean {
  const trimmed = value.trim();
  if (trimmed.length < min) {
    return false;
  }
  if (max !== undefined && trimmed.length > max) {
    return false;
  }
  return true;
}

export function isInNumberRange(value: number, min?: number, max?: number): boolean {
  if (min !== undefined && value < min) {
    return false;
  }
  if (max !== undefined && value > max) {
    return false;
  }
  return true;
}

// --- Validator API (componibile, per `useFormValidation`) ---
// Ogni validatore restituisce `string | null` (msg errore o null se valido/vuoto).
// `validators.required()` gestisce il check vuoto separatamente.
export type Validator<V = string> = (value: V) => string | null;

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) {
    return true;
  }
  if (typeof value === 'string') {
    return value.trim().length === 0;
  }
  if (Array.isArray(value)) {
    return value.length === 0;
  }
  return false;
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string' && !isEmpty(value)) {
    const n = Number(value.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

const requiredValidator =
  (msg = 'Campo obbligatorio'): Validator<unknown> =>
  (v) =>
    isEmpty(v) ? msg : null;

function regexValidator(regex: RegExp, msg: string, transform?: (v: string) => string): Validator {
  return (v) => {
    if (isEmpty(v)) {
      return null;
    }
    const target = transform ? transform(v) : v;
    return regex.test(target) ? null : msg;
  };
}

const emailValidator = (msg = 'Email non valida'): Validator => regexValidator(EMAIL_REGEX, msg, (v) => v.trim());

const minLengthValidator =
  (n: number, msg?: string): Validator =>
  (v) => {
    if (isEmpty(v)) {
      return null;
    }
    return v.length < n ? (msg ?? `Minimo ${String(n)} caratteri`) : null;
  };

const maxLengthValidator =
  (n: number, msg?: string): Validator =>
  (v) => {
    if (isEmpty(v)) {
      return null;
    }
    return v.length > n ? (msg ?? `Massimo ${String(n)} caratteri`) : null;
  };

interface PasswordOpts {
  minLength?: number;
  requireUppercase?: boolean;
  requireDigit?: boolean;
}

function checkPasswordRules(v: string, opts: PasswordOpts): string | null {
  const min = opts.minLength ?? PASSWORD_MIN;
  if (v.length < min) {
    return `Minimo ${String(min)} caratteri`;
  }
  if (v.length > PASSWORD_MAX) {
    return `Massimo ${String(PASSWORD_MAX)} caratteri`;
  }
  if ((opts.requireUppercase ?? true) && !/[A-Z]/.test(v)) {
    return 'Serve almeno una lettera maiuscola';
  }
  if ((opts.requireDigit ?? true) && !/[0-9]/.test(v)) {
    return 'Serve almeno un numero';
  }
  return null;
}

const passwordValidator =
  (opts: PasswordOpts = {}): Validator =>
  (v) =>
    isEmpty(v) ? null : checkPasswordRules(v, opts);

const phoneValidator = (msg = 'Numero di telefono non valido'): Validator => regexValidator(PHONE_REGEX, msg);

function describingValidator(
  regex: RegExp,
  transform: (v: string) => string,
  describe: (s: string) => string,
): Validator {
  return (v) => {
    if (isEmpty(v)) {return null;}
    const target = transform(v);
    return regex.test(target) ? null : describe(target);
  };
}

const trim = (v: string): string => v.trim();
const normalizeIban = (v: string): string => v.replace(/\s/g, '').toUpperCase();

const partitaIvaValidator = (): Validator => describingValidator(PIVA_REGEX, trim, describePivaError);
const codiceFiscaleValidator = (): Validator => describingValidator(CF_REGEX, trim, describeCfError);
const ibanValidator = (): Validator => describingValidator(IBAN_REGEX, normalizeIban, describeIbanError);
const capValidator = (): Validator => describingValidator(CAP_REGEX, trim, describeCapError);
const totpValidator = (msg = 'Codice non valido'): Validator => regexValidator(TOTP_REGEX, msg, trim);

const minNumberValidator =
  (n: number, msg?: string): Validator<string | number> =>
  (v) => {
    const num = asNumber(v);
    if (num === null) {
      return null;
    }
    return num < n ? (msg ?? `Valore minimo ${String(n)}`) : null;
  };

const maxNumberValidator =
  (n: number, msg?: string): Validator<string | number> =>
  (v) => {
    const num = asNumber(v);
    if (num === null) {
      return null;
    }
    return num > n ? (msg ?? `Valore massimo ${String(n)}`) : null;
  };

const numberValidator =
  (msg = 'Valore non valido'): Validator<string | number> =>
  (v) => {
    if (typeof v === 'number') {
      return Number.isFinite(v) ? null : msg;
    }
    if (typeof v === 'string' && !isEmpty(v)) {
      return asNumber(v) === null ? msg : null;
    }
    return null;
  };

const patternValidator = (regex: RegExp, msg = 'Formato non valido'): Validator => regexValidator(regex, msg);

function compose<V>(...list: Validator<V>[]): Validator<V> {
  return (value) => {
    for (const validator of list) {
      const err = validator(value);
      if (err !== null) {
        return err;
      }
    }
    return null;
  };
}

export const validators = {
  required: requiredValidator,
  email: emailValidator,
  minLength: minLengthValidator,
  maxLength: maxLengthValidator,
  password: passwordValidator,
  phone: phoneValidator,
  codiceFiscale: codiceFiscaleValidator,
  partitaIva: partitaIvaValidator,
  iban: ibanValidator,
  cap: capValidator,
  totp: totpValidator,
  minNumber: minNumberValidator,
  maxNumber: maxNumberValidator,
  number: numberValidator,
  pattern: patternValidator,
  compose,
} as const;
