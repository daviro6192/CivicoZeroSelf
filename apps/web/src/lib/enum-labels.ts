export const UNIT_TYPE_LABELS: Record<string, string> = {
  appartamento: 'Appartamento',
  unita_indipendente: 'Unità indipendente',
  ufficio: 'Ufficio',
  negozio: 'Negozio',
  magazzino: 'Magazzino',
  box_auto: 'Box auto',
  cantina: 'Cantina',
};

export const CONDOMINO_ROLE_LABELS: Record<string, string> = {
  proprietario: 'Proprietario',
  comproprietario: 'Comproprietario',
  nudo_proprietario: 'Nudo proprietario',
  usufruttuario: 'Usufruttuario',
  affittuario: 'Affittuario',
  comodatario: 'Comodatario',
};

export const SUPPLIER_CATEGORY_LABELS: Record<string, string> = {
  idraulica: 'Idraulica',
  elettricista: 'Elettricista',
  pulizie: 'Pulizie',
  ascensori: 'Ascensori',
  giardinaggio: 'Giardinaggio',
  edilizia: 'Edilizia',
  altro: 'Altro',
};

export const DOCUMENT_CATEGORY_LABELS: Record<string, string> = {
  altro: 'Altro',
  verbale: 'Verbale',
  nomina: 'Nomina',
  assicurazione: 'Assicurazione',
  estratto_conto: 'Estratto conto',
  bilancio: 'Bilancio',
  regolamento: 'Regolamento',
  fattura: 'Fattura',
  contratto: 'Contratto',
};

export function labelFor(map: Record<string, string>, value: string | undefined | null): string {
  if (!value) {
    return '';
  }
  return map[value] ?? value;
}
