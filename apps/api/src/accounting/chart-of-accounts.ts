import { AccountType } from '@prisma/client';

export interface ChartTemplateChild {
  code: string;
  name: string;
}

export interface ChartTemplateGroup {
  code: string;
  name: string;
  type: AccountType;
  children: ChartTemplateChild[];
}

// Well-known leaf account codes used by automatic postings (rates, credit notes, ...).
export const ACCOUNT_CODES = {
  cassa: '1.01',
  banca: '1.02',
  creditiCondomini: '1.10',
  creditiMorosi: '1.11',
  debitiFornitori: '2.01',
  debitiErario: '2.02',
  fondoRiserva: '2.10',
  fondiStraordinari: '2.11',
  avanzoEserciziPrecedenti: '3.01',
  risultatoEsercizio: '3.02',
  quoteOrdinarie: '4.01',
  quoteStraordinarie: '4.02',
  interessiMora: '4.03',
  noteCredito: '4.04',
  altriRicavi: '4.10',
  redditiPartiComuni: '4.20',
  canoneUnico: '5.60',
  altriCosti: '5.90',
} as const;

// Default condominium chart of accounts, seeded per building and freely editable afterwards.
export const DEFAULT_CHART: ChartTemplateGroup[] = [
  {
    code: '1',
    name: 'Attività',
    type: 'asset',
    children: [
      { code: ACCOUNT_CODES.cassa, name: 'Cassa' },
      { code: ACCOUNT_CODES.banca, name: 'Banca c/c' },
      { code: ACCOUNT_CODES.creditiCondomini, name: 'Crediti v/condomini' },
      { code: ACCOUNT_CODES.creditiMorosi, name: 'Crediti v/condomini morosi' },
      { code: '1.20', name: 'Crediti diversi' },
    ],
  },
  {
    code: '2',
    name: 'Passività',
    type: 'liability',
    children: [
      { code: ACCOUNT_CODES.debitiFornitori, name: 'Debiti v/fornitori' },
      { code: ACCOUNT_CODES.debitiErario, name: 'Debiti v/Erario per ritenute' },
      { code: ACCOUNT_CODES.fondoRiserva, name: 'Fondo di riserva' },
      { code: ACCOUNT_CODES.fondiStraordinari, name: 'Fondi lavori straordinari' },
      { code: '2.20', name: 'Debiti diversi' },
    ],
  },
  {
    code: '3',
    name: 'Patrimonio netto',
    type: 'equity',
    children: [
      { code: ACCOUNT_CODES.avanzoEserciziPrecedenti, name: 'Avanzo/disavanzo esercizi precedenti' },
      { code: ACCOUNT_CODES.risultatoEsercizio, name: "Risultato d'esercizio" },
    ],
  },
  {
    code: '4',
    name: 'Ricavi',
    type: 'income',
    children: [
      { code: ACCOUNT_CODES.quoteOrdinarie, name: 'Quote condominiali ordinarie' },
      { code: ACCOUNT_CODES.quoteStraordinarie, name: 'Quote straordinarie' },
      { code: ACCOUNT_CODES.interessiMora, name: 'Interessi di mora' },
      { code: ACCOUNT_CODES.noteCredito, name: 'Note di credito a condomini' },
      { code: ACCOUNT_CODES.altriRicavi, name: 'Altri ricavi' },
      { code: ACCOUNT_CODES.redditiPartiComuni, name: 'Redditi da parti comuni' },
    ],
  },
  {
    code: '5',
    name: 'Costi',
    type: 'expense',
    children: [
      { code: '5.01', name: 'Energia elettrica' },
      { code: '5.02', name: 'Gas' },
      { code: '5.03', name: 'Acqua' },
      { code: '5.04', name: 'Riscaldamento' },
      { code: '5.10', name: 'Pulizie' },
      { code: '5.11', name: 'Giardinaggio' },
      { code: '5.12', name: 'Ascensore' },
      { code: '5.20', name: 'Manutenzioni' },
      { code: '5.30', name: 'Assicurazione' },
      { code: '5.40', name: 'Compenso amministratore' },
      { code: '5.50', name: 'Spese bancarie' },
      { code: ACCOUNT_CODES.canoneUnico, name: 'Canone unico patrimoniale' },
      { code: ACCOUNT_CODES.altriCosti, name: 'Altri costi' },
    ],
  },
];

export function chartCodes(chart: ChartTemplateGroup[]): string[] {
  return chart.flatMap((group) => [group.code, ...group.children.map((child) => child.code)]);
}
