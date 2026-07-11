/**
 * Detailed validation error messages: explain WHY a value fails so the user
 * can correct it without guessing. Mirror constraints in
 * packages/shared/src/decorators/field-define.decorator.ts.
 */

export function describePivaError(trimmed: string): string {
  if (/\D/.test(trimmed)) {
    return 'La partita IVA può contenere solo cifre numeriche';
  }
  if (trimmed.length < 11) {
    const missing = 11 - trimmed.length;
    return `La partita IVA deve essere di 11 cifre numeriche (mancano ${String(missing)} ${missing === 1 ? 'cifra' : 'cifre'})`;
  }
  if (trimmed.length > 11) {
    const excess = trimmed.length - 11;
    return `La partita IVA deve essere di 11 cifre numeriche (${String(excess)} ${excess === 1 ? 'cifra in eccesso' : 'cifre in eccesso'})`;
  }
  return 'La partita IVA non e nel formato corretto';
}

export function describeCfError(trimmed: string): string {
  if (trimmed.length !== 16) {
    return `Il codice fiscale deve essere di 16 caratteri (attuali: ${String(trimmed.length)})`;
  }
  return 'Il codice fiscale non e nel formato corretto (6 lettere, 2 cifre, 1 lettera, 2 cifre, 1 lettera, 3 cifre, 1 lettera)';
}

export function describeIbanError(normalized: string): string {
  if (normalized.length < 15) {
    return `L'IBAN e troppo corto (almeno 15 caratteri, attuali ${String(normalized.length)})`;
  }
  if (normalized.length > 34) {
    return `L'IBAN e troppo lungo (massimo 34 caratteri, attuali ${String(normalized.length)})`;
  }
  if (!/^[A-Z]{2}/.test(normalized)) {
    return "L'IBAN deve iniziare con il codice paese di 2 lettere (es. IT)";
  }
  return "L'IBAN non e nel formato corretto";
}

export function describeCapError(trimmed: string): string {
  if (/\D/.test(trimmed)) {
    return 'Il CAP può contenere solo cifre numeriche';
  }
  return `Il CAP deve essere di 5 cifre numeriche (attuali: ${String(trimmed.length)})`;
}
