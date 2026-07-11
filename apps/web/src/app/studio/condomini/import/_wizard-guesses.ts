import type { CondominoColumnMapping, CondominoFieldKey, UnitColumnMapping, UnitFieldKey } from './_wizard-lib';

const CONDOMINO_GUESSES: Record<CondominoFieldKey, string[]> = {
  firstName: ['firstname', 'nome', 'name'],
  lastName: ['lastname', 'cognome', 'surname'],
  email: ['email', 'mail', 'eaddress'],
  phone: ['phone', 'telefono', 'tel', 'cellulare'],
  codiceFiscale: ['codicefiscale', 'cf', 'fiscalcode'],
  unitNumber: ['unitnumber', 'unita', 'unità', 'unit', 'numero', 'interno'],
  titolo: ['titolo', 'title', 'ruolo'],
  mainOwner: ['mainowner', 'proprietarioprincipale', 'principaleproprietario', 'propprincipale'],
  mainTenant: ['maintenant', 'affittuarioprincipale', 'principaleaffittuario', 'affprincipale', 'inquilinoprincipale'],
};

const UNIT_GUESSES: Record<UnitFieldKey, string[]> = {
  number: ['number', 'numero', 'unita', 'unità', 'interno'],
  floor: ['floor', 'piano'],
  type: ['type', 'tipo', 'tipologia'],
  sqm: ['sqm', 'mq', 'superficie'],
  millesimi: ['millesimi'],
  foglio: ['foglio'],
  particella: ['particella'],
  subalterno: ['subalterno', 'sub'],
  categoriaCatastale: ['categoriacatastale', 'categoria'],
  renditaCatastale: ['renditacatastale', 'rendita'],
  occupantsCount: ['occupantscount', 'numeropersone', 'persone', 'abitanti', 'occupanti'],
};

function guess<T extends string>(headers: string[], guesses: Record<T, string[]>): Partial<Record<T, string>> {
  const normalized = new Map<string, string>();
  for (const h of headers) {
    normalized.set(h.toLowerCase().replace(/[_\s]/g, ''), h);
  }
  const mapping: Partial<Record<T, string>> = {};
  for (const [field, candidates] of Object.entries(guesses) as [T, string[]][]) {
    for (const c of candidates) {
      const match = normalized.get(c);
      if (match) {
        mapping[field] = match;
        break;
      }
    }
  }
  return mapping;
}

export function autoGuessCondominoMapping(headers: string[]): CondominoColumnMapping {
  return guess(headers, CONDOMINO_GUESSES);
}

export function autoGuessUnitMapping(headers: string[]): UnitColumnMapping {
  return guess(headers, UNIT_GUESSES);
}
