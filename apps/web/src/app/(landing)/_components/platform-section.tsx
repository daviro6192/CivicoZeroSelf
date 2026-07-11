import { type ReactElement } from 'react';
import Link from 'next/link';
import { Building2, ArrowRight, CheckCircle, Bell, Home as HomeIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

const defaultStudioFeatures = [
  'Dashboard avanzata con analytics e KPI',
  'Contabilita, bilanci e rate automatiche',
  'AI per analisi documenti e estratti conto',
  'Fornitori, contratti e manutenzioni',
  'Assemblee con quorum in tempo reale',
  'Comunicazioni e notifiche massive',
];

const defaultConnectFeatures = [
  'Visualizzazione rate e stato pagamenti',
  'Segnalazioni con tracking in tempo reale',
  'Documenti del condominio scaricabili',
  'Assemblee, delibere e verbali',
  'Notifiche push istantanee',
  'Profilo e dati personali GDPR',
];

export interface PlatformSectionProps {
  subtitle?: string;
  title?: string;
  description?: string;
  studioTitle?: string;
  studioDescription?: string;
  studioFeatures?: string[];
  connectTitle?: string;
  connectDescription?: string;
  connectFeatures?: string[];
}

function StudioPanel(): ReactElement {
  return (
    <div className="bg-gradient-to-br from-primary-500 to-primary-600 rounded-3xl p-8 lg:p-10 shadow-2xl shadow-primary-500/20">
      <div className="space-y-3">
        {['Dashboard', 'Immobili', 'Finanze', 'Assemblee', 'Ticket'].map((item, i) => (
          <div
            key={item}
            className="flex items-center gap-3 bg-white/10 rounded-xl px-4 py-3 backdrop-blur-sm"
            style={{ animationDelay: `${String(i * 100)}ms` }}
          >
            <div className="h-2 w-2 rounded-full bg-accent-300" />
            <span className="text-sm font-medium text-white/90">{item}</span>
            <div className="ml-auto h-2 bg-white/20 rounded-full flex-1 max-w-[100px]">
              <div className="h-full bg-accent-400 rounded-full" style={{ width: `${String(85 - i * 12)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ConnectPanel(): ReactElement {
  return (
    <div className="bg-gradient-to-br from-accent-400 to-accent-500 rounded-3xl p-8 lg:p-10 shadow-2xl shadow-accent-400/20">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-2xl bg-white/20 flex items-center justify-center">
          <Bell className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Nuova rata disponibile</p>
          <p className="text-xs text-white/60">Q1 2026 — EUR 850,00</p>
        </div>
      </div>
      <div className="space-y-2">
        {['Rate e pagamenti', 'Segnalazioni', 'Documenti', 'Profilo'].map((item) => (
          <div
            key={item}
            className="bg-white/10 rounded-xl px-4 py-3 text-sm font-medium text-white/[0.85] backdrop-blur-sm"
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

function FeatureList({ items, color }: { items: string[]; color: string }): ReactElement {
  return (
    <ul className="space-y-3 mb-8">
      {items.map((f) => (
        <li key={f} className="flex items-start gap-3">
          <CheckCircle className={`h-5 w-5 ${color} mt-0.5 flex-shrink-0`} />
          <span className="text-sm text-gray-700">{f}</span>
        </li>
      ))}
    </ul>
  );
}

function StudioBlock({
  title,
  description,
  features,
}: {
  title?: string;
  description?: string;
  features?: string[];
}): ReactElement {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12 items-center animate-reveal-up">
      <div>
        <div className="flex items-center gap-3 mb-6">
          <div className="h-14 w-14 rounded-2xl bg-primary-500 flex items-center justify-center">
            <Building2 className="h-7 w-7 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-extrabold text-gray-900">{title ?? 'Studio'}</h3>
            <p className="text-sm text-gray-500">Per l&apos;amministratore</p>
          </div>
        </div>
        <p className="text-gray-600 mb-6 leading-relaxed">
          {description ?? 'Un hub centralizzato per gestire ogni aspetto dei tuoi condomini.'}
        </p>
        <FeatureList items={features?.length ? features : defaultStudioFeatures} color="text-primary-400" />
        <Link href="/studio/dashboard">
          <Button variant="default" size="lg" className="gap-2">
            Esplora Studio <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
      <StudioPanel />
    </div>
  );
}

function ConnectBlock({
  title,
  description,
  features,
}: {
  title?: string;
  description?: string;
  features?: string[];
}): ReactElement {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center animate-reveal-up">
      <div className="order-2 lg:order-1">
        <ConnectPanel />
      </div>
      <div className="order-1 lg:order-2">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-14 w-14 rounded-2xl bg-accent-400 flex items-center justify-center">
            <HomeIcon className="h-7 w-7 text-white" />
          </div>
          <div>
            <h3 className="text-2xl font-extrabold text-gray-900">{title ?? 'Connect'}</h3>
            <p className="text-sm text-gray-500">Per il condomino</p>
          </div>
        </div>
        <p className="text-gray-600 mb-6 leading-relaxed">
          {description ??
            'Un portale trasparente dove ogni condomino può controllare rate, documenti e segnalare problemi.'}
        </p>
        <FeatureList items={features?.length ? features : defaultConnectFeatures} color="text-accent-400" />
        <Link href="/connect/home">
          <Button variant="accent" size="lg" className="gap-2">
            Esplora Connect <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}

export function PlatformSection(props: PlatformSectionProps): ReactElement {
  return (
    <section className="py-24 md:py-32 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-20 animate-reveal-up">
          <p className="text-sm font-semibold text-accent-400 uppercase tracking-widest mb-3">
            {props.subtitle ?? 'Piattaforma'}
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">
            {props.title ?? 'Due anime. Un sistema.'}
          </h2>
          <p className="text-lg text-gray-500 max-w-xl mx-auto">
            {props.description ?? 'Interfacce dedicate per chi amministra e per chi abita.'}
          </p>
        </div>
        <StudioBlock title={props.studioTitle} description={props.studioDescription} features={props.studioFeatures} />
        <ConnectBlock
          title={props.connectTitle}
          description={props.connectDescription}
          features={props.connectFeatures}
        />
      </div>
    </section>
  );
}
