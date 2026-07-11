import { type ReactElement } from 'react';
import { fetchFaqs, type CmsFaq } from '@/lib/sanity';
import FaqAccordion from './faq-accordion';

const defaultFaqs: CmsFaq[] = [
  {
    question: 'Come funziona la migrazione dei dati dal mio gestionale attuale?',
    answer:
      "Civico Zero supporta l'importazione dati dai principali gestionali condominiali in formato CSV, Excel e XML. Il nostro team di onboarding ti assiste gratuitamente durante tutta la fase di migrazione, garantendo la correttezza dei dati trasferiti. Il processo richiede mediamente 3-5 giorni lavorativi.",
    category: 'generale',
    order: 0,
  },
  {
    question: "I condomini devono installare un'applicazione?",
    answer:
      "No, Civico Zero Connect e una web-app progressiva (PWA) accessibile da qualsiasi browser, sia da desktop che da smartphone. I condomini possono comunque aggiungerla alla schermata home del telefono per un'esperienza simile a un'app nativa, senza passare dagli store.",
    category: 'generale',
    order: 1,
  },
  {
    question: 'Come viene gestita la sicurezza dei dati sensibili?',
    answer:
      'Tutti i dati sono crittografati sia in transito (TLS 1.3) che a riposo (AES-256). I server si trovano in data center europei certificati ISO 27001. Eseguiamo backup automatici giornalieri con retention di 90 giorni e audit di sicurezza trimestrali da parte di enti terzi.',
    category: 'privacy',
    order: 2,
  },
  {
    question: 'E possibile gestire più condomini da un unico account?',
    answer:
      "Assolutamente si. Lo Studio di Civico Zero e progettato per la gestione multi-condominio. Puoi passare da un condominio all'altro con un click, oppure visualizzare dashboard aggregate per avere una panoramica completa di tutto il tuo portafoglio.",
    category: 'account',
    order: 3,
  },
  {
    question: 'Come funziona il sistema di ticketing?',
    answer:
      "I condomini possono aprire segnalazioni direttamente dalla piattaforma Connect, allegando foto e descrizioni. Le segnalazioni vengono automaticamente categorizzate e assegnate. L'amministratore può monitorare lo stato di ogni ticket, assegnarlo a fornitori e comunicare aggiornamenti in tempo reale.",
    category: 'generale',
    order: 4,
  },
  {
    question: 'Quali sono i metodi di pagamento supportati?',
    answer:
      "Civico Zero supporta pagamenti tramite bollettino postale, bonifico SEPA, SDD (addebito diretto), e carte di credito/debito. L'integrazione con i principali gateway di pagamento permette ai condomini di saldare le rate direttamente dalla piattaforma.",
    category: 'finanze',
    order: 5,
  },
  {
    question: 'E possibile organizzare assemblee online?',
    answer:
      'Si, la piattaforma include un modulo per le assemblee virtuali con sistema di voto elettronico certificato, gestione delle deleghe digitali, calcolo automatico dei quorum e verbalizzazione assistita. Le assemblee possono essere svolte in modalita mista (in presenza + online).',
    category: 'assemblee',
    order: 6,
  },
  {
    question: 'Che tipo di supporto tecnico e incluso?',
    answer:
      'Tutti i piani includono supporto via email con risposta entro 24 ore lavorative. I piani Professional e Enterprise includono supporto telefonico dedicato, chat in tempo reale e un account manager personale. Offriamo inoltre webinar formativi mensili gratuiti per tutti gli utenti.',
    category: 'piano',
    order: 7,
  },
];

export default async function FaqPage(): Promise<ReactElement> {
  const cmsFaqs = await fetchFaqs().catch(() => null);
  const source = cmsFaqs?.length ? cmsFaqs : defaultFaqs;
  const faqs = source.map((f) => ({ q: f.question, a: f.answer }));

  return <FaqAccordion faqs={faqs} />;
}
