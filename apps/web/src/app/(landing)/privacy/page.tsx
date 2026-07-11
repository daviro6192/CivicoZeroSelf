import type { ReactElement } from 'react';
import { Shield } from 'lucide-react';

export default function PrivacyPage(): ReactElement {
  return (
    <div className="flex flex-col">
      <PrivacyHero />
      <PrivacyContent />
    </div>
  );
}

function PrivacyHero(): ReactElement {
  return (
    <section className="bg-gradient-to-b from-primary-50 to-white pt-32 pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary-100 mb-6">
          <Shield className="h-7 w-7 text-primary-400" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Privacy Policy</h1>
        <p className="text-lg text-gray-500">
          Informativa sul trattamento dei dati personali ai sensi del Regolamento UE 2016/679 (GDPR)
        </p>
      </div>
    </section>
  );
}

function PrivacyContent(): ReactElement {
  return (
    <section className="py-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <S n={1} t="Titolare del trattamento">
          Il Titolare del trattamento e Civico Zero S.r.l., con sede legale in Italia. Contatto: privacy@civicozero.app.
        </S>

        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-3">2. Dati raccolti</h2>
          <ul className="space-y-2 text-gray-600">
            <Li>Dati identificativi: nome, cognome, codice fiscale, email, telefono</Li>
            <Li>Dati di navigazione: indirizzo IP, browser, pagine visitate</Li>
            <Li>Dati condominiali: informazioni immobili, quote, documenti</Li>
            <Li>Dati di pagamento: elaborati tramite provider terzi PCI-DSS</Li>
          </ul>
        </div>

        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-3">3. Finalita</h2>
          <ul className="space-y-2 text-gray-600">
            <Li>Erogazione del servizio di gestione condominiale</Li>
            <Li>Gestione account utente e autenticazione</Li>
            <Li>Comunicazioni di servizio</Li>
            <Li>Adempimento obblighi legali e fiscali</Li>
            <Li>Miglioramento del servizio</Li>
          </ul>
        </div>

        <S n={4} t="Base giuridica">
          Esecuzione contratto (Art. 6.1.b), obblighi legali (Art. 6.1.c), legittimo interesse (Art. 6.1.f), consenso
          (Art. 6.1.a).
        </S>
        <S n={5} t="Conservazione">
          Dati account: durata rapporto + 10 anni (fiscale). Dati navigazione: max 24 mesi.
        </S>

        <PrivacyRights />

        <div className="border-t border-gray-200 pt-8">
          <p className="text-sm text-gray-400">Ultimo aggiornamento: Marzo 2026</p>
        </div>
      </div>
    </section>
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
function Li({ children }: { children: React.ReactNode }): ReactElement {
  return (
    <li className="flex items-start gap-2">
      <span className="h-1.5 w-1.5 rounded-full bg-primary-400 mt-2 flex-shrink-0" />
      {children}
    </li>
  );
}

function PrivacyRights(): ReactElement {
  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-3">6. Diritti dell&apos;interessato</h2>
      <ul className="space-y-2 text-gray-600">
        <Li>Accesso, rettifica e cancellazione dei dati</Li>
        <Li>Limitazione e opposizione al trattamento</Li>
        <Li>Portabilita dei dati</Li>
        <Li>Reclamo all&apos;Autorità Garante</Li>
      </ul>
      <p className="text-gray-600 mt-3">Contatto: privacy@civicozero.app</p>
    </div>
  );
}
