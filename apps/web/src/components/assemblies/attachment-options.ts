export const ATTACHMENT_KIND_OPTIONS = [
  { value: 'pre', label: 'Pre-assemblea' },
  { value: 'post', label: 'Post-assemblea' },
  { value: 'verbale_firmato', label: 'Verbale firmato' },
  { value: 'altro', label: 'Altro' },
];

export const DOCUMENT_CATEGORY_OPTIONS = [
  'regolamento',
  'bilancio',
  'verbale',
  'contratto',
  'certificazione',
  'assicurazione',
  'estratto_conto',
  'convocazione',
  'nomina',
  'altro',
].map((c) => ({ value: c, label: c }));
