import type { ReactElement } from 'react';
import { FileText } from 'lucide-react';

export default function TerminiPage(): ReactElement {
  return (
    <div className="flex flex-col">
      <section className="bg-gradient-to-b from-primary-50 to-white pt-32 pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary-100 mb-6">
            <FileText className="h-7 w-7 text-primary-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Termini di Servizio</h1>
          <p className="text-lg text-gray-500">Condizioni generali di utilizzo della piattaforma Civico Zero</p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <S n={1} t="Oggetto">
            La piattaforma Civico Zero fornisce strumenti digitali per la gestione condominiale, accessibili tramite
            abbonamento. I presenti Termini regolano l&apos;accesso e l&apos;utilizzo di tutti i servizi offerti.
          </S>
          <S n={2} t="Registrazione e Account">
            L&apos;utente deve fornire informazioni veritiere e mantenere aggiornati i propri dati. L&apos;account e
            personale e non cedibile. L&apos;utente e responsabile della sicurezza delle proprie credenziali.
          </S>
          <S n={3} t="Obblighi dell'utente">
            L&apos;utente si impegna a utilizzare la piattaforma in conformita alla normativa vigente, a non caricare
            contenuti illeciti e a non tentare di accedere a dati di altri utenti.
          </S>
          <S n={4} t="Piani e Pagamenti">
            Il piano Freemium e gratuito con funzionalita limitate. Il piano Pro richiede un abbonamento mensile
            elaborato tramite Stripe. Il rinnovo e automatico salvo disdetta entro 7 giorni dalla scadenza.
          </S>
          <S n={5} t="Proprietà intellettuale">
            Tutti i diritti sulla piattaforma appartengono a Civico Zero S.r.l. L&apos;utente mantiene la proprietà dei
            contenuti caricati e concede una licenza d&apos;uso limitata per l&apos;erogazione del servizio.
          </S>
          <S n={6} t="Limitazione di responsabilita">
            Civico Zero non e responsabile per danni indiretti, perdite di dati per cause di forza maggiore o
            interruzioni temporanee per manutenzione. Il servizio e fornito &quot;as is&quot; con garanzia best-effort.
          </S>
          <S n={7} t="Recesso e Cancellazione">
            L&apos;utente può recedere in qualsiasi momento. Alla cancellazione dell&apos;account, i dati vengono
            rimossi entro 30 giorni, salvo obbligo di conservazione fiscale decennale.
          </S>
          <S n={8} t="Foro competente">
            Per qualsiasi controversia, il foro competente e quello di Milano. I presenti Termini sono regolati dalla
            legge italiana.
          </S>

          <div className="border-t border-gray-200 pt-8">
            <p className="text-sm text-gray-400">Ultimo aggiornamento: Marzo 2026</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function S({ n, t, children }: { n: number; t: string; children: React.ReactNode }): ReactElement {
  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-3">
        {n}. {t}
      </h2>
      <p className="text-gray-600 leading-relaxed">{children}</p>
    </div>
  );
}
