export function formatPhoneIT(raw: string | null | undefined): string {
  if (!raw) {
    return '';
  }
  let digits = raw.replace(/\s+/g, '').replace(/[^\d+]/g, '');
  if (digits.startsWith('00')) {
    digits = `+${digits.slice(2)}`;
  }
  if (!digits.startsWith('+')) {
    digits = `+39${digits.replace(/^39/, '')}`;
  }
  const rest = digits.slice(3);
  if (rest.startsWith('3') && rest.length >= 9) {
    return `+39 ${rest.slice(0, 3)} ${rest.slice(3, 6)} ${rest.slice(6)}`;
  }
  if (rest.startsWith('0') && rest.length >= 7) {
    const cityLen = rest.startsWith('06') || rest.startsWith('02') ? 2 : 3;
    return `+39 ${rest.slice(0, cityLen)} ${rest.slice(cityLen)}`;
  }
  return digits;
}
