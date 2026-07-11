export function maskName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= 1) {
    return trimmed;
  }
  if (trimmed.length <= 2) {
    return `${trimmed[0] ?? ''}*`;
  }
  return `${trimmed.slice(0, 2)}${'*'.repeat(Math.max(1, trimmed.length - 2))}`;
}

export function maskEmail(email: string): string {
  const trimmed = email.trim();
  const at = trimmed.indexOf('@');
  if (at <= 0) {
    return trimmed;
  }
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at);
  const visible = local.slice(0, 1);
  const masked = '*'.repeat(Math.max(1, local.length - 1));
  return `${visible}${masked}${domain}`;
}

export function maskPhone(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.length <= 4) {
    return '*'.repeat(trimmed.length);
  }
  const last3 = trimmed.slice(-3);
  const masked = '*'.repeat(trimmed.length - 3);
  return `${masked}${last3}`;
}

export function maskCodiceFiscale(cf: string): string {
  const trimmed = cf.trim().toUpperCase();
  if (trimmed.length <= 6) {
    return trimmed;
  }
  const prefix = trimmed.slice(0, 3);
  const suffix = trimmed.slice(-3);
  const masked = '*'.repeat(trimmed.length - 6);
  return `${prefix}${masked}${suffix}`;
}
