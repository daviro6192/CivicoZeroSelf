import { type ReactElement } from 'react';
import { LayoutDashboard, Users, Sparkles, ShieldCheck } from 'lucide-react';

interface ValuePropItem {
  icon: typeof LayoutDashboard;
  title: string;
  desc: string;
}

interface AuthHeroPanelProps {
  eyebrow?: string;
  title?: ReactElement | string;
  description?: string;
  valueProps?: ValuePropItem[];
}

const DEFAULT_VALUE_PROPS: ValuePropItem[] = [
  {
    icon: LayoutDashboard,
    title: 'Dashboard chiara',
    desc: 'KPI in tempo reale, agenda prioritizzata e azioni rapide.',
  },
  {
    icon: Users,
    title: 'Connect per i condomini',
    desc: 'Accesso a documenti, rate e segnalazioni dal loro portale.',
  },
  { icon: Sparkles, title: 'AI integrata', desc: 'Categorizzazione documenti e analisi bilanci.' },
];

const DEFAULT_TITLE = (
  <>
    Gestione condominiale
    <br />
    <span className="text-accent-300">senza compromessi</span>
  </>
);

export function AuthHeroPanel({
  eyebrow = 'CivicoZero',
  title = DEFAULT_TITLE,
  description = 'Lo studio di amministrazione condominiale, semplice e moderno. Tutto in un solo posto.',
  valueProps = DEFAULT_VALUE_PROPS,
}: AuthHeroPanelProps): ReactElement {
  return (
    <div className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-primary-800 text-white overflow-hidden h-full min-h-screen">
      <div className="absolute inset-0 opacity-20" aria-hidden="true">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-accent-400 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 w-96 h-96 rounded-full bg-primary-400 blur-3xl" />
      </div>
      <div className="relative h-full px-8 lg:px-12 py-10 lg:py-16 flex flex-col justify-between gap-10">
        <HeroHeader />
        <HeroValueProps eyebrow={eyebrow} title={title} description={description} valueProps={valueProps} />
        <HeroFooter />
      </div>
    </div>
  );
}

function HeroHeader(): ReactElement {
  return (
    <div>
      <img src="/logo.svg" alt="CivicoZero" className="h-9 w-auto brightness-0 invert" />
    </div>
  );
}

function HeroValueProps({
  eyebrow,
  title,
  description,
  valueProps,
}: {
  eyebrow: string;
  title: ReactElement | string;
  description: string;
  valueProps: ValuePropItem[];
}): ReactElement {
  return (
    <div className="space-y-8 lg:space-y-10">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-300 mb-3">{eyebrow}</p>
        <h1 className="text-3xl lg:text-4xl xl:text-5xl font-bold leading-[1.1]">{title}</h1>
        <p className="text-base lg:text-lg text-primary-100/90 mt-4 max-w-md">{description}</p>
      </div>
      <ul className="space-y-4">
        {valueProps.map((vp) => (
          <ValueProp key={vp.title} icon={vp.icon} title={vp.title} desc={vp.desc} />
        ))}
      </ul>
    </div>
  );
}

function ValueProp({
  icon: Icon,
  title,
  desc,
}: {
  icon: typeof LayoutDashboard;
  title: string;
  desc: string;
}): ReactElement {
  return (
    <li className="flex items-start gap-4">
      <div className="h-10 w-10 rounded-xl bg-white/10 backdrop-blur-sm ring-1 ring-white/15 flex items-center justify-center flex-shrink-0">
        <Icon className="h-5 w-5 text-accent-300" />
      </div>
      <div>
        <p className="font-semibold leading-tight">{title}</p>
        <p className="text-sm text-primary-100/80 leading-relaxed mt-0.5">{desc}</p>
      </div>
    </li>
  );
}

function HeroFooter(): ReactElement {
  return (
    <div className="flex items-center gap-2 text-xs text-primary-100/70">
      <ShieldCheck className="h-4 w-4 text-accent-300" />
      Conforme GDPR &middot; dati cifrati &middot; backup giornalieri
    </div>
  );
}
