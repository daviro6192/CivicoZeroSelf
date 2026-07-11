import type { ReactElement } from 'react';
import { Shield } from 'lucide-react';

function CookieHero(): ReactElement {
  return (
    <section className="bg-gradient-to-b from-primary-50 to-white pt-32 pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary-100 mb-6">
          <Shield className="h-7 w-7 text-primary-400" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Cookie Policy</h1>
        <p className="text-lg text-gray-500">Informativa sull&apos;utilizzo dei cookie sulla piattaforma Civico Zero</p>
      </div>
    </section>
  );
}

export default function CookiePolicyPage(): ReactElement {
  return (
    <div className="flex flex-col">
      <CookieHero />
      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-3">Cosa sono i cookie</h2>
            <p className="text-gray-600 leading-relaxed">
              I cookie sono piccoli file di testo memorizzati sul dispositivo dell&apos;utente. Vengono utilizzati per
              migliorare l&apos;esperienza di navigazione e fornire funzionalita personalizzate.
            </p>
          </div>

          <CookieCard title="Cookie Tecnici (necessari)" tag="Sempre attivi" tagColor="text-success-600 bg-success-50">
            Essenziali per il funzionamento della piattaforma. Includono cookie di sessione, autenticazione e preferenze
            utente. Non possono essere disattivati.
          </CookieCard>

          <CookieCard title="Cookie Analitici" tag="Opzionali" tagColor="text-warning-600 bg-warning-50">
            Raccolgono informazioni aggregate sull&apos;utilizzo della piattaforma (visitatori, pagine visitate, tempo
            di permanenza). I dati sono anonimizzati.
          </CookieCard>

          <CookieCard title="Cookie di Profilazione" tag="Non utilizzati" tagColor="text-gray-500 bg-gray-100">
            Al momento Civico Zero non utilizza cookie di profilazione ne di marketing. Qualora venissero introdotti,
            sarà richiesto consenso esplicito.
          </CookieCard>

          <div>
            <h2 className="text-xl font-bold text-gray-900 mb-3">Gestione dei cookie</h2>
            <p className="text-gray-600 leading-relaxed">
              L&apos;utente può gestire le preferenze cookie tramite il banner accessibile dal footer, oppure dalle
              impostazioni del browser.
            </p>
          </div>

          <div className="border-t border-gray-200 pt-8">
            <p className="text-sm text-gray-400">Ultimo aggiornamento: Marzo 2026</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function CookieCard({
  title,
  tag,
  tagColor,
  children,
}: {
  title: string;
  tag: string;
  tagColor: string;
  children: React.ReactNode;
}): ReactElement {
  return (
    <div className="p-5 rounded-2xl border border-gray-200 bg-white">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-bold text-gray-900">{title}</h2>
        <span className={`text-xs font-semibold px-3 py-1 rounded-full ${tagColor}`}>{tag}</span>
      </div>
      <p className="text-gray-600 leading-relaxed">{children}</p>
    </div>
  );
}
