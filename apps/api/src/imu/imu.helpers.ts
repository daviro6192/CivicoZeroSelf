// IMU on the censible common parts owned by the condominium (portineria
// lodging, shops, garages...): taxable base from the cadastral income
// revalued 5% times the category multiplier, split into acconto (June 16,
// 50%) and saldo (December 16). Codice tributo 3918 (altri fabbricati).

export const IMU_CODICE_TRIBUTO = '3918';

const RENDITA_REVALUATION = 1.05;
const DEFAULT_MULTIPLIER = 160;

const EXACT_MULTIPLIERS: Record<string, number> = {
  A10: 80,
  D5: 80,
  C1: 55,
  C3: 140,
  C4: 140,
  C5: 140,
};

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function normalizeCategoria(categoria: string): string {
  return categoria.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function moltiplicatoreCatastale(categoria: string): number {
  const normalized = normalizeCategoria(categoria);
  const exact = EXACT_MULTIPLIERS[normalized];
  if (exact !== undefined) {
    return exact;
  }
  if (normalized.startsWith('B')) {
    return 140;
  }
  if (normalized.startsWith('D')) {
    return 65;
  }
  return DEFAULT_MULTIPLIER;
}

export interface ImuInput {
  categoria: string;
  rendita: number;
  possessoPct: number;
  aliquota: number;
}

export interface ImuAmounts {
  moltiplicatore: number;
  base: number;
  annua: number;
  acconto: number;
  saldo: number;
}

export function computeImu(input: ImuInput): ImuAmounts {
  const moltiplicatore = moltiplicatoreCatastale(input.categoria);
  const base = round2(input.rendita * RENDITA_REVALUATION * moltiplicatore);
  const annua = round2(((base * input.aliquota) / 1000) * (input.possessoPct / 100));
  const acconto = round2(annua / 2);
  return { moltiplicatore, base, annua, acconto, saldo: round2(annua - acconto) };
}
