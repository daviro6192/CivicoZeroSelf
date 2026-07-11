import type { LegalDocumentResponseDto } from '@civicozero/shared/dto/legal';

export const legalDocuments: LegalDocumentResponseDto[] = [
  {
    type: 'privacy_policy',
    version: '2.1',
    content:
      '<h1>Informativa sulla Privacy</h1><p>Ai sensi del Regolamento UE 2016/679 (GDPR), il Titolare del trattamento dei dati personali raccolti tramite la piattaforma CivicoZero informa che i dati forniti saranno trattati con modalita informatiche e telematiche per le finalita connesse alla gestione condominiale.</p><p>I dati saranno conservati per il tempo strettamente necessario al perseguimento delle finalita indicate e comunque non oltre i termini previsti dalla normativa vigente.</p>',
    publishedAt: '2026-01-15T00:00:00Z',
    updatedAt: '2026-01-15T00:00:00Z',
  },
  {
    type: 'terms_of_service',
    version: '1.4',
    content:
      "<h1>Termini e Condizioni di Servizio</h1><p>I presenti Termini regolano l'utilizzo della piattaforma CivicoZero per la gestione condominiale digitale. L'accesso e l'utilizzo della piattaforma comportano l'accettazione integrale dei presenti Termini.</p><p>Il servizio e destinato ad amministratori di condominio, studi professionali e condomini per la gestione delle attivita condominiali ordinarie e straordinarie.</p>",
    publishedAt: '2025-11-01T00:00:00Z',
    updatedAt: '2026-02-10T00:00:00Z',
  },
  {
    type: 'cookie_policy',
    version: '1.2',
    content:
      "<h1>Cookie Policy</h1><p>La piattaforma CivicoZero utilizza cookie tecnici necessari al funzionamento del servizio e, previo consenso, cookie analitici per migliorare l'esperienza utente. I cookie tecnici non richiedono consenso in quanto strettamente necessari alla fruizione del servizio.</p><p>E possibile gestire le preferenze sui cookie in qualsiasi momento dalla sezione dedicata nelle impostazioni del profilo.</p>",
    publishedAt: '2025-09-01T00:00:00Z',
    updatedAt: '2025-12-20T00:00:00Z',
  },
];
