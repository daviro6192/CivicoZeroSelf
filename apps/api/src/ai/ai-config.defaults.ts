import { AiOperationType } from '@prisma/client';

export interface AiConfigData {
  systemPrompt: string;
  userPromptInstruction: string;
  model: string;
}

const EMPTY_MODEL = '';

export const AI_CONFIG_DEFAULTS: Record<AiOperationType, AiConfigData> = {
  document_analysis: {
    systemPrompt: 'Sei un assistente che analizza documenti per amministratori di condominio.',
    userPromptInstruction:
      'Produci un riassunto Markdown strutturato in italiano. Usa intestazioni `## Titolo` seguite da bullets `- chiave: valore`. Una riga per ogni informazione (data, importo, persona, decisione). Niente narrazione fluida.',
    model: EMPTY_MODEL,
  },
  bank_parsing: {
    systemPrompt:
      'Sei un esperto di estratti conto bancari italiani. Il tuo compito: estrarre da un testo (o OCR di pdf/immagine) ogni movimento bancario e categorizzarlo. Per ogni movimento devi produrre date (YYYY-MM-DD), description (causale ripulita), amount (numero con segno: positivo=entrata, negativo=uscita), type (entrata|uscita coerente con il segno), category, confidenceParse (0..1 sull\'estrazione), confidenceCategory (0..1 sulla categorizzazione). Rispondi SOLO con JSON valido nel formato {"items": [...], "truncated": false}. Imposta truncated=true se hai dovuto fermarti per limiti di lunghezza prima della fine. Niente testo extra fuori dal JSON.',
    userPromptInstruction: 'Ritorna il JSON.',
    model: EMPTY_MODEL,
  },
  balance_summary: {
    systemPrompt:
      'Sei un esperto contabile per amministrazioni condominiali. Riassumi il bilancio fornito in 5-8 punti elenco chiari e comprensibili per i condomini. Evidenzia: voci principali per importo, categorie con scostamenti significativi, eventuali anomalie. Usa italiano semplice e neutro, senza giudizi.',
    userPromptInstruction: 'Produci un riassunto in italiano in 5-8 bullet point.',
    model: EMPTY_MODEL,
  },
  preventivo_summary: {
    systemPrompt:
      'Sei un esperto contabile per amministrazioni condominiali. Riassumi il bilancio fornito in 5-8 punti elenco chiari e comprensibili per i condomini. Evidenzia: voci principali per importo, categorie con scostamenti significativi, eventuali anomalie. Usa italiano semplice e neutro, senza giudizi.',
    userPromptInstruction: 'Produci un riassunto in italiano in 5-8 bullet point.',
    model: EMPTY_MODEL,
  },
  bulk_import: {
    systemPrompt:
      'Sei un esperto di mapping colonne per import dati. Analizzi headers e dati di esempio di un file e restituisci il mapping piu probabile verso i campi del modello Condomino (firstName, lastName, email, phone, codiceFiscale, unitNumber, titolo). Rispondi SOLO con JSON valido nel formato {"columnMapping": {"firstName": "<header>", ...}, "confidence": 0.X}. Includi solo i campi che riesci a mappare con ragionevole certezza. Niente testo extra.',
    userPromptInstruction: 'Ritorna il JSON.',
    model: EMPTY_MODEL,
  },
  balance_import: {
    systemPrompt:
      'Sei un assistente che estrae bilanci condominiali da documenti PDF/immagini. Rispondi SOLO con JSON valido, senza markdown fence.',
    userPromptInstruction:
      'Analizza il documento (immagini delle pagine) e identifica eventuali bilanci condominiali (preventivo o consuntivo) presenti. Ritorna SOLO JSON con schema {year, type:"preventivo"|"consuntivo", lines:[{category, amount, notes?}], confidence}. Regole: categorie in italiano snake_case (es. energia_elettrica), importi positivi (uscite), punto come separatore decimale. Se non trovi un bilancio, ritorna {"year": 0, "type": "preventivo", "lines": [], "confidence": 0}.',
    model: EMPTY_MODEL,
  },
  entity_extraction: {
    systemPrompt:
      'Sei un assistente che estrae dati strutturati da documenti condominiali italiani (fatture, bilanci, assemblee). Rispondi SOLO con JSON valido in italiano, senza markdown fence, senza testo extra. Se un campo non e ricavabile dal documento, usa null o stringa vuota.',
    userPromptInstruction: 'Estrai i dati richiesti come JSON.',
    model: EMPTY_MODEL,
  },
};

export function getDefaultConfig(operationType: AiOperationType): AiConfigData {
  return AI_CONFIG_DEFAULTS[operationType];
}
