import { BadRequestException } from '@nestjs/common';
import { XMLParser } from 'fast-xml-parser';

export interface ParsedFatturaSupplier {
  piva?: string;
  codiceFiscale?: string;
  name: string;
}

export interface ParsedFatturaDocument {
  number: string;
  issueDate: string; // yyyy-mm-dd
  totalAmount: number;
  imponibile: number;
  iva: number;
  aliquotaIva?: number;
  ritenutaAmount?: number;
  ritenutaAliquota?: number;
}

export interface ParsedFatturaPA {
  supplier: ParsedFatturaSupplier;
  documents: ParsedFatturaDocument[];
}

const parser = new XMLParser({
  ignoreAttributes: true,
  removeNSPrefix: true,
  parseTagValue: false,
  trimValues: true,
});

function asArray<T>(value: T | T[] | undefined): T[] {
  if (value === undefined || value === null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function text(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim() !== '') {
    return value.trim();
  }
  if (typeof value === 'number') {
    return String(value);
  }
  return undefined;
}

function decimal(value: unknown): number | undefined {
  const raw = text(value);
  if (raw === undefined) {
    return undefined;
  }
  const parsed = Number(raw.replace(',', '.'));
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : undefined;
}

function parseSupplier(header: Record<string, unknown>): ParsedFatturaSupplier {
  const cedente = asRecord(header.CedentePrestatore);
  const anagrafici = asRecord(cedente.DatiAnagrafici);
  const idFiscale = asRecord(anagrafici.IdFiscaleIVA);
  const anagrafica = asRecord(anagrafici.Anagrafica);
  const denominazione = text(anagrafica.Denominazione);
  const nomeCognome = [text(anagrafica.Nome), text(anagrafica.Cognome)].filter(Boolean).join(' ');
  const name = denominazione ?? nomeCognome;
  if (!name) {
    throw new BadRequestException('FATTURAPA_MISSING_SUPPLIER');
  }
  return {
    piva: text(idFiscale.IdCodice),
    codiceFiscale: text(anagrafici.CodiceFiscale),
    name,
  };
}

function parseRiepiloghi(body: Record<string, unknown>): { imponibile: number; iva: number; aliquota?: number } {
  const beniServizi = asRecord(body.DatiBeniServizi);
  const riepiloghi = asArray(beniServizi.DatiRiepilogo).map(asRecord);
  let imponibile = 0;
  let iva = 0;
  let mainAliquota: number | undefined;
  let mainImponibile = -1;
  for (const riepilogo of riepiloghi) {
    const rowImponibile = decimal(riepilogo.ImponibileImporto) ?? 0;
    imponibile += rowImponibile;
    iva += decimal(riepilogo.Imposta) ?? 0;
    if (rowImponibile > mainImponibile) {
      mainImponibile = rowImponibile;
      mainAliquota = decimal(riepilogo.AliquotaIVA);
    }
  }
  return {
    imponibile: Math.round(imponibile * 100) / 100,
    iva: Math.round(iva * 100) / 100,
    aliquota: mainAliquota,
  };
}

function parseRitenuta(datiDocumento: Record<string, unknown>): {
  amount?: number;
  aliquota?: number;
} {
  const ritenute = asArray(datiDocumento.DatiRitenuta).map(asRecord);
  if (ritenute.length === 0) {
    return {};
  }
  let amount = 0;
  for (const ritenuta of ritenute) {
    amount += decimal(ritenuta.ImportoRitenuta) ?? 0;
  }
  return {
    amount: Math.round(amount * 100) / 100,
    aliquota: decimal(asRecord(ritenute[0]).AliquotaRitenuta),
  };
}

function parseBody(body: Record<string, unknown>): ParsedFatturaDocument {
  const datiGenerali = asRecord(body.DatiGenerali);
  const datiDocumento = asRecord(datiGenerali.DatiGeneraliDocumento);
  const number = text(datiDocumento.Numero);
  const issueDate = text(datiDocumento.Data);
  if (!number || !issueDate || Number.isNaN(new Date(issueDate).getTime())) {
    throw new BadRequestException('FATTURAPA_MISSING_DOCUMENT_DATA');
  }
  const { imponibile, iva, aliquota } = parseRiepiloghi(body);
  const ritenuta = parseRitenuta(datiDocumento);
  const totalAmount = decimal(datiDocumento.ImportoTotaleDocumento) ?? Math.round((imponibile + iva) * 100) / 100;
  if (totalAmount <= 0) {
    throw new BadRequestException('FATTURAPA_MISSING_DOCUMENT_DATA');
  }
  return {
    number,
    issueDate,
    totalAmount,
    imponibile,
    iva,
    aliquotaIva: aliquota,
    ritenutaAmount: ritenuta.amount,
    ritenutaAliquota: ritenuta.aliquota,
  };
}

// Deterministic FatturaPA parser: supplier identity plus one document per FatturaElettronicaBody.
export function parseFatturaPA(xml: string): ParsedFatturaPA {
  let root: Record<string, unknown>;
  try {
    root = asRecord(parser.parse(xml));
  } catch {
    throw new BadRequestException('INVALID_FATTURAPA_XML');
  }
  const fattura = asRecord(root.FatturaElettronica);
  const header = asRecord(fattura.FatturaElettronicaHeader);
  const bodies = asArray(fattura.FatturaElettronicaBody).map(asRecord);
  if (Object.keys(header).length === 0 || bodies.length === 0) {
    throw new BadRequestException('INVALID_FATTURAPA_XML');
  }
  const supplier = parseSupplier(header);
  if (!supplier.piva && !supplier.codiceFiscale) {
    throw new BadRequestException('FATTURAPA_MISSING_SUPPLIER');
  }
  return {
    supplier,
    documents: bodies.map(parseBody),
  };
}
