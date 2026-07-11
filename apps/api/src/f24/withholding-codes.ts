// Codici tributo for condominium withholding payments (modello F24, sezione Erario).
// 4% (art. 25-ter DPR 600/73, appalti): 1019 for IRPEF subjects, 1020 for IRES subjects.
// 20% (art. 25, professionals): 1040.
export const CODICI_TRIBUTO = {
  ritenuta4Irpef: '1019',
  ritenuta4Ires: '1020',
  ritenuta20: '1040',
} as const;

const PERSONAL_CF_LENGTH = 16;

// A 16-char alphanumeric codice fiscale identifies a natural person (IRPEF);
// an 11-digit one (or none, company with piva only) identifies an IRES subject.
function isIrpefSubject(codiceFiscale: string | null | undefined): boolean {
  const cf = (codiceFiscale ?? '').replace(/\s/g, '');
  return cf.length === PERSONAL_CF_LENGTH && /[a-z]/i.test(cf);
}

export function resolveCodiceTributo(ritenutaType: number, supplierCodiceFiscale?: string | null): string | null {
  if (ritenutaType === 20) {
    return CODICI_TRIBUTO.ritenuta20;
  }
  if (ritenutaType === 4) {
    return isIrpefSubject(supplierCodiceFiscale) ? CODICI_TRIBUTO.ritenuta4Irpef : CODICI_TRIBUTO.ritenuta4Ires;
  }
  return null;
}
