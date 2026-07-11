export const ALLOWED_AI_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'image/jpeg',
  'image/png',
  'text/plain',
  'text/csv',
  'text/markdown',
] as const;

export type AllowedAiMimeType = (typeof ALLOWED_AI_MIME_TYPES)[number];

export const UNSUPPORTED_DOC_MESSAGE = 'Il formato .doc non è supportato. Convertire il file in .docx e riprovare.';

const TEXT_EXTENSIONS = new Set(['txt', 'csv', 'md']);
const PDF_EXTENSIONS = new Set(['pdf']);
const DOCX_EXTENSIONS = new Set(['docx']);
const DOC_EXTENSIONS = new Set(['doc']);
const XLSX_EXTENSIONS = new Set(['xlsx', 'xls']);
const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg']);

export type AiFileKind = 'pdf' | 'docx' | 'xlsx' | 'image' | 'text';

const KIND_RULES: Array<{ kind: AiFileKind; mimes: string[]; exts: Set<string> }> = [
  { kind: 'pdf', mimes: ['application/pdf'], exts: PDF_EXTENSIONS },
  {
    kind: 'docx',
    mimes: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    exts: DOCX_EXTENSIONS,
  },
  {
    kind: 'xlsx',
    mimes: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/vnd.ms-excel'],
    exts: XLSX_EXTENSIONS,
  },
];

function matchesByMimePrefix(mimetype: string, prefix: string, exts: Set<string>, ext: string): boolean {
  return mimetype.startsWith(prefix) || exts.has(ext);
}

export function classifyFile(mimetype: string, filename: string): AiFileKind | 'unsupported' {
  const ext = (filename.split('.').pop() ?? '').toLowerCase();
  if (DOC_EXTENSIONS.has(ext)) {
    return 'unsupported';
  }
  for (const rule of KIND_RULES) {
    if (rule.mimes.includes(mimetype) || rule.exts.has(ext)) {
      return rule.kind;
    }
  }
  if (matchesByMimePrefix(mimetype, 'image/', IMAGE_EXTENSIONS, ext)) {
    return 'image';
  }
  if (matchesByMimePrefix(mimetype, 'text/', TEXT_EXTENSIONS, ext)) {
    return 'text';
  }
  return 'unsupported';
}

export const AI_DISCLAIMER =
  'Risultato generato automaticamente da AI. Verificare sempre i dati prima di utilizzarli. CivicoZero non si assume responsabilità per errori, omissioni o interpretazioni inesatte.';
