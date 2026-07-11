// Mappa codici di errore backend (NestJS exception messages) -> testi italiani user-friendly.
// I codici sono enumerati da `throw new XxxException('CODE')` nei service api.

import { ApiClientError } from './api-client';

export const ERROR_MESSAGES: Record<string, string> = {
  // Auth e sessione
  INVALID_CREDENTIALS: 'Email o password errate',
  CONDOMINO_NO_UNIT:
    "Il tuo profilo non è ancora associato a un'unità immobiliare. Contatta l'amministratore del condominio.",
  USER_NOT_FOUND: 'Utente non trovato',
  USER_ALREADY_EXISTS: 'Esiste già un account con questa email',
  INVALID_PASSWORD: 'Password errata',
  SAME_EMAIL: 'La nuova email coincide con quella attuale',
  EMAIL_TAKEN: 'Questa email è già in uso',
  EMAIL_ALREADY_TAKEN: 'Questa email è già in uso',
  EMAIL_ALREADY_VERIFIED: 'Email già verificata',
  EMAIL_ALREADY_REGISTERED_OTHER_ROLE:
    "Questa email è già registrata come condomino o fornitore. Accedi alla tua area dedicata, oppure usa un'altra email per creare lo studio.",
  EMAIL_CHANGE_TOKEN_EXPIRED: 'Il link per il cambio email è scaduto',
  EMAIL_VERIFY_TOKEN_EXPIRED: 'Il link di verifica email è scaduto',
  ACTIVATION_TOKEN_EXPIRED: 'Il link di attivazione è scaduto',
  ACTIVATION_TOKEN_INVALID: 'Link di attivazione non valido',
  RESET_TOKEN_INVALID: 'Il link per reimpostare la password non è valido, richiedine uno nuovo',
  RESET_TOKEN_EXPIRED: 'Il link per reimpostare la password è scaduto, richiedine uno nuovo',
  REFRESH_TOKEN_INVALID: 'Sessione non valida, accedi nuovamente',
  REFRESH_TOKEN_REUSED: 'Sessione invalidata per sicurezza, accedi nuovamente',
  TWO_FA_REQUIRED: 'Codice di verifica a due fattori richiesto',
  TWO_FA_INVALID: 'Codice di verifica a due fattori non valido',
  NO_PASSKEYS_REGISTERED: 'Nessuna passkey registrata per questo account',
  SESSION_DATA_CORRUPTED: 'Sessione corrotta, accedi nuovamente',
  TOKEN_EXPIRED: 'Sessione scaduta, accedi nuovamente',

  // Plan e billing
  PLAN_NOT_FOUND: 'Piano non trovato',
  PLAN_LIMIT_REACHED: 'Hai raggiunto il limite del tuo piano',
  PLAN_IN_USE: 'Piano in uso, non può essere eliminato',
  PLAN_FEATURE_LOCKED: 'Funzionalità non inclusa nel tuo piano',
  PLAN_UPGRADE_REQUIRED: 'Per questa operazione serve un piano superiore',
  CHECKOUT_SESSION_FAILED: 'Errore nella creazione della sessione di pagamento',
  SUBSCRIPTION_NOT_FOUND: 'Nessun abbonamento attivo',
  STAFF_LIMIT_REACHED: 'Hai raggiunto il limite di staff del tuo piano',
  STORAGE_QUOTA_EXCEEDED: 'Spazio documenti esaurito',

  // GDPR
  CONSENT_NOT_FOUND: 'Consenso non trovato',
  EXPORT_ALREADY_REQUESTED: 'Hai già richiesto un export di dati di recente',
  DELETION_ALREADY_REQUESTED: 'Hai già una richiesta di cancellazione attiva',
  DELETION_ALREADY_COMPLETED: 'Cancellazione già completata',
  DELETION_REQUEST_NOT_FOUND: 'Richiesta di cancellazione non trovata',
  GRACE_PERIOD_EXPIRED: 'Periodo di grazia scaduto, impossibile annullare',
  INVALID_UNSUBSCRIBE_TOKEN: 'Link di disiscrizione non valido o scaduto',

  // Risorse generiche
  RESOURCE_NOT_FOUND: 'Risorsa non trovata',
  RESOURCE_IN_USE: 'Risorsa in uso, non può essere eliminata',
  DUPLICATE_ENTRY: 'Esiste già una voce con questi dati',
  STUDIO_NOT_FOUND: 'Studio non trovato',
  STUDIO_ADMIN_NOT_FOUND: 'Amministratore studio non trovato',
  NO_STUDIO: 'Nessuno studio associato all’account',

  // Immobili e condomini
  BUILDING_NOT_FOUND: 'Immobile non trovato',
  CONDOMINO_NOT_FOUND: 'Condomino non trovato',
  CONDOMINO_NOT_ACTIVE: 'Condomino non attivo',
  CONDOMINO_EMAIL_MISSING: 'Il condomino non ha un indirizzo email',
  CONDOMINO_NOT_IN_BUILDING: 'Il condomino non appartiene a questo immobile',
  ONLY_CONDOMINO: 'Operazione consentita solo a un condomino',
  SAME_CONDOMINO: 'Il condomino di destinazione è lo stesso',
  NEW_CONDOMINO_REQUIRED: 'Devi specificare il nuovo condomino',
  UNIT_HAS_NO_OWNER: 'L’unità non ha un proprietario',
  UNIT_NUMBER_ALREADY_EXISTS: 'Esiste già un’unità con questo numero',
  UNIT_ALREADY_HAS_PROPRIETARIO:
    'L’unità ha già un proprietario. Cambia titolo a quello esistente prima di assegnarne uno nuovo.',
  UNIT_CONDOMINO_ALREADY_EXISTS: 'Questo condomino è già titolare di questa unità',

  // Operativo
  SUPPLIER_NOT_FOUND: 'Fornitore non trovato',
  AGENDA_ITEM_NOT_FOUND: 'Voce di agenda non trovata',
  PARTICIPANT_NOT_FOUND: 'Partecipante non trovato',

  // Finance
  RATES_ALREADY_EXIST: 'Le rate per questo trimestre sono già state generate',
  RATE_NOT_FOUND: 'Rata non trovata',
  OVERPAYMENT: 'L’importo supera quello dovuto',
  NO_BALANCE_SHEET: 'Nessun bilancio disponibile per il calcolo',
  NO_MILLESIMI: 'Nessun millesimi configurato per il calcolo',
  NO_TRANSACTIONS_IN_YEAR: 'Nessuna transazione registrata per questo anno',
  REPORT_ALREADY_EXISTS: 'Bilancio già esistente per questo anno',
  ALREADY_VOIDED: 'Operazione già annullata',
  NOT_DRAFT: 'Operazione consentita solo su elementi in bozza',
  INVALID_STATUS: 'Stato non valido per questa operazione',

  // Assemblee
  ASSEMBLY_NOT_FOUND: 'Assemblea non trovata',
  ASSEMBLY_CONCLUDED: 'Assemblea già conclusa',
  ASSEMBLY_NOT_EDITABLE: 'Assemblea non modificabile in questo stato',
  ASSEMBLY_ALREADY_STARTED: 'Assemblea già iniziata, modifica partecipanti non consentita',
  PARTICIPANT_ALREADY_EXISTS: "Questo condomino è già partecipante dell'assemblea",
  QUORUM_NOT_REACHED: 'Quorum non raggiunto',
  NOT_CONCLUDED: 'Assemblea non ancora conclusa',
  MINUTES_ALREADY_SENT: 'Il verbale è già stato inviato ai condòmini',
  ASSEMBLY_NO_PARTICIPANTS: "L'assemblea non ha partecipanti a cui inviare il verbale",
  ASSEMBLY_NO_EMAIL_RECIPIENTS: 'Nessun partecipante ha email valida o notifiche attive: verbale non inviato',
  NOT_CONVOKED: 'Assemblea non ancora convocata',
  NOT_IN_PROGRESS: 'Assemblea non in corso',
  INVALID_DELEGATE: 'Delegato non valido',
  RSVP_NOT_ALLOWED: 'Risposta alla convocazione non consentita',
  MINIMUM_NOTICE_NOT_MET: 'Preavviso minimo per la convocazione non rispettato',
  CANNOT_CANCEL: 'Assemblea non annullabile in questo stato',
  CANNOT_DELEGATE_SELF: 'Un condomino non può delegare se stesso',
  DUPLICATE_PARTICIPANT_ID: 'Hai indicato lo stesso partecipante più volte',
  PARTICIPANT_NOT_IN_ASSEMBLY: 'Il partecipante non fa parte di questa assemblea',
  RESOLUTION_NOT_FOUND: 'Delibera non trovata',
  ALREADY_ATTACHED: 'Questo documento è già allegato all’assemblea',
  DOCUMENT_ALREADY_LINKED: 'Il documento è già collegato a un’assemblea',
  DOCUMENT_BUILDING_MISMATCH: 'Il documento appartiene a un altro immobile',
  DOCUMENT_NOT_FOUND: 'Documento non trovato',
  JOB_NOT_FOUND: 'Elaborazione non trovata',
  JOB_NOT_RETRYABLE: 'Elaborazione non ripetibile',

  // Comunicazioni
  COMMUNICATION_NOT_DRAFT: 'La comunicazione non è in bozza',
  COMMUNICATION_NOT_APPROVED: 'La comunicazione non è ancora approvata',
  COMMUNICATION_CANNOT_CANCEL: 'La comunicazione non può essere annullata',

  // File
  FILE_REQUIRED: 'File richiesto',
  FILE_TOO_LARGE: 'File troppo grande',
  UNSUPPORTED_FILE_TYPE: 'Tipo di file non supportato',
  DOWNLOAD_FAILED: 'Download fallito',

  // Transazioni
  TRANSACTION_NOT_FOUND: 'Transazione non trovata',

  // Movimenti bancari e import estratto conto
  MOVEMENT_RECONCILED: 'Movimento già riconciliato: non è possibile modificarlo o eliminarlo',
  FILES_REQUIRED: 'Nessun file selezionato',
  EMPTY_STATEMENT_FILE: 'Il file è vuoto',
  UNSUPPORTED_STATEMENT_FORMAT: 'Formato del file non supportato (usa CSV, Excel o CBI)',
  INVALID_STATEMENT_FILE: 'File non leggibile o danneggiato',
  CSV_HEADER_NOT_FOUND: 'Intestazione delle colonne non riconosciuta nel file',
  DATE_COLUMN_NOT_FOUND: 'Colonna data non trovata nel file',
  AMOUNT_COLUMN_NOT_FOUND: 'Colonna importo non trovata nel file',
  NO_MOVEMENT_ROWS: 'Nessuna riga movimento riconosciuta nel file',
  IMPORT_FAILED: 'Importazione non riuscita, controlla il file e riprova',

  // Generico
  FORBIDDEN: 'Operazione non consentita',
  RATE_LIMITED: 'Troppe richieste, riprova tra qualche istante',
  UNKNOWN: 'Si è verificato un errore imprevisto. Riprova o ricarica la pagina.',
};

const STATUS_FALLBACKS: Record<number, string> = {
  400: 'Verifica i dati inseriti',
  401: 'Sessione scaduta, accedi nuovamente',
  403: 'Non hai i permessi per questa operazione',
  404: 'Risorsa non trovata',
  409: 'Operazione in conflitto con lo stato corrente',
  413: 'Contenuto troppo grande',
  422: 'Dati non validi',
  429: 'Troppe richieste, riprova tra qualche istante',
};

function isErrorCode(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z][A-Z0-9_]*$/.test(value);
}

function lookupCodeMessage(candidate: string | string[] | null | undefined): string | null {
  if (typeof candidate !== 'string' || !isErrorCode(candidate)) {
    return null;
  }
  return ERROR_MESSAGES[candidate] ?? null;
}

function lookupStatusFallback(status: number | undefined): string | null {
  if (status === undefined) {
    return null;
  }
  if (STATUS_FALLBACKS[status]) {
    return STATUS_FALLBACKS[status];
  }
  if (status >= 500) {
    return 'Errore del server, riprova tra qualche istante';
  }
  return null;
}

const RAW_VALIDATOR_PATTERNS = /\bmust be\b|\bshould be\b|\bisNotEmpty\b|\bmust match\b|\bmust contain\b/i;
const RAW_VALIDATOR_EXTRA = /\bmust not be\b|regular expression/i;

function looksLikeRawValidatorMessage(value: string): boolean {
  return RAW_VALIDATOR_PATTERNS.test(value) || RAW_VALIDATOR_EXTRA.test(value);
}

function joinValidationMessages(messages: string[]): string | null {
  const clean = messages.filter((m) => typeof m === 'string' && m.length > 0 && !looksLikeRawValidatorMessage(m));
  if (clean.length === 0) {
    return null;
  }
  return clean.join(' • ');
}

function extractMessageFromBody(message: string | string[] | null | undefined): string | null {
  if (Array.isArray(message)) {
    return joinValidationMessages(message);
  }
  if (typeof message !== 'string' || message.length === 0) {
    return null;
  }
  if (isErrorCode(message) || looksLikeRawValidatorMessage(message)) {
    return null;
  }
  return message;
}

function lookupKnownCode(code: string | string[] | null | undefined): string | null {
  if (typeof code !== 'string' || code === 'UNKNOWN') {
    return null;
  }
  return lookupCodeMessage(code);
}

export function resolveErrorMessage(opts: {
  code?: string | string[] | null;
  message?: string | string[] | null;
  statusCode?: number;
}): string {
  const knownCodeMessage = lookupKnownCode(opts.code);
  if (knownCodeMessage) {
    return knownCodeMessage;
  }
  const bodyMessage = extractMessageFromBody(opts.message);
  if (bodyMessage) {
    return bodyMessage;
  }
  const fallbackCodeMessage = typeof opts.code === 'string' ? lookupCodeMessage(opts.code) : null;
  if (fallbackCodeMessage) {
    return fallbackCodeMessage;
  }
  const statusMessage = lookupStatusFallback(opts.statusCode);
  if (statusMessage) {
    return statusMessage;
  }

  return 'Si è verificato un errore imprevisto. Riprova o ricarica la pagina.';
}

// Helper for components: return the resolved user-friendly message for an unknown error,
// falling back to the provided fallback text for non-ApiClientError (network, runtime).
// IMPORTANT: when used inside a try/catch around `api()`, the global ApiErrorListener
// has already shown a toast for ApiClientError, so prefer suppressing duplicates by
// only displaying the result when the error is NOT an ApiClientError.
export function errorToMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiClientError) {
    return resolveErrorMessage({
      code: err.code,
      message: err.rawMessage ?? err.message,
      statusCode: err.statusCode,
    });
  }
  return fallback;
}
