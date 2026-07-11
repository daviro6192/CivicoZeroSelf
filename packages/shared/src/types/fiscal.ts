// FatturaPA fiscal regime codes (RF03 was abolished).
export const REGIMI_FISCALI = [
  'RF01',
  'RF02',
  'RF04',
  'RF05',
  'RF06',
  'RF07',
  'RF08',
  'RF09',
  'RF10',
  'RF11',
  'RF12',
  'RF13',
  'RF14',
  'RF15',
  'RF16',
  'RF17',
  'RF18',
  'RF19',
] as const;
export type RegimeFiscale = (typeof REGIMI_FISCALI)[number];

export const REGIME_FISCALE_LABELS: Record<RegimeFiscale, string> = {
  RF01: 'Ordinario',
  RF02: 'Contribuenti minimi',
  RF04: 'Agricoltura e attività connesse',
  RF05: 'Vendita sali e tabacchi',
  RF06: 'Commercio fiammiferi',
  RF07: 'Editoria',
  RF08: 'Gestione servizi telefonia pubblica',
  RF09: 'Rivendita documenti di trasporto',
  RF10: 'Intrattenimenti e giochi',
  RF11: 'Agenzie viaggi e turismo',
  RF12: 'Agriturismo',
  RF13: 'Vendite a domicilio',
  RF14: 'Rivendita beni usati e oggetti d’arte',
  RF15: 'Agenzie vendite all’asta',
  RF16: 'IVA per cassa P.A.',
  RF17: 'IVA per cassa',
  RF18: 'Altro',
  RF19: 'Regime forfettario',
};

// Default withholding tax rate applied to the supplier (ritenuta d'acconto).
export const RITENUTA_TYPES = [0, 4, 20] as const;
export type RitenutaType = (typeof RITENUTA_TYPES)[number];
