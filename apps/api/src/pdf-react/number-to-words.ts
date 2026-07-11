// Italian number-to-words, used to spell out the day and year in the legal minutes opening
// (e.g. "Il giorno TREDICI del mese di MAGGIO dell'anno DUEMILAVENTICINQUE"). Covers 0-9999,
// which is enough for days (1-31) and years.

const UNITS = [
  'zero',
  'uno',
  'due',
  'tre',
  'quattro',
  'cinque',
  'sei',
  'sette',
  'otto',
  'nove',
  'dieci',
  'undici',
  'dodici',
  'tredici',
  'quattordici',
  'quindici',
  'sedici',
  'diciassette',
  'diciotto',
  'diciannove',
];

const TENS = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];

function twoDigits(n: number): string {
  if (n < 20) {
    return UNITS[n] ?? '';
  }
  const tens = TENS[Math.floor(n / 10)] ?? '';
  const unit = n % 10;
  if (unit === 0) {
    return tens;
  }
  // drop the final vowel of the tens before "uno" and "otto" (ventuno, ventotto, trentuno...)
  const base = unit === 1 || unit === 8 ? tens.slice(0, -1) : tens;
  return base + (UNITS[unit] ?? '');
}

function threeDigits(n: number): string {
  if (n < 100) {
    return twoDigits(n);
  }
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const prefix = hundreds === 1 ? 'cento' : `${UNITS[hundreds] ?? ''}cento`;
  return rest === 0 ? prefix : prefix + twoDigits(rest);
}

export function numberToItalianWords(n: number): string {
  if (n <= 0) {
    return 'zero';
  }
  if (n < 1000) {
    return threeDigits(n);
  }
  const thousands = Math.floor(n / 1000);
  const rest = n % 1000;
  const prefix = thousands === 1 ? 'mille' : `${threeDigits(thousands)}mila`;
  return rest === 0 ? prefix : prefix + threeDigits(rest);
}
