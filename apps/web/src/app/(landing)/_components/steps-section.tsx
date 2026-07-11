import { type ReactElement } from 'react';
import { type LucideIcon, UserPlus, Building2, BarChart3 } from 'lucide-react';

const iconMap: Record<string, LucideIcon> = { UserPlus, Building2, BarChart3 };

const defaultSteps = [
  {
    num: '01',
    icon: 'UserPlus',
    title: 'Registrati',
    desc: 'Crea il tuo account in 30 secondi. Nessuna carta di credito richiesta.',
  },
  {
    num: '02',
    icon: 'Building2',
    title: 'Configura',
    desc: 'Aggiungi i tuoi immobili, importa i condomini e personalizza le impostazioni.',
  },
  {
    num: '03',
    icon: 'BarChart3',
    title: 'Gestisci',
    desc: "Finanze, assemblee, manutenzioni e comunicazioni in un'unica piattaforma.",
  },
];

export interface StepsSectionProps {
  subtitle?: string;
  title?: string;
  steps?: { num: string; icon: string; title: string; description: string }[];
}

export function StepsSection({ subtitle, title, steps: cmsSteps }: StepsSectionProps): ReactElement {
  const steps = cmsSteps?.length
    ? cmsSteps.map((s) => ({ num: s.num, icon: s.icon, title: s.title, desc: s.description }))
    : defaultSteps;

  return (
    <section className="py-24 md:py-32 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-20 animate-reveal-up">
          <p className="text-sm font-semibold text-accent-400 uppercase tracking-widest mb-3">
            {subtitle ?? 'Come funziona'}
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 tracking-tight">
            {title ?? 'Operativo in 3 passi'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
          {steps.map((s, i) => {
            const Icon = iconMap[s.icon] ?? UserPlus;
            return (
              <div
                key={s.num}
                className="text-center group animate-reveal-up"
                style={{ animationDelay: `${String((i + 1) * 100)}ms` }}
              >
                <div className="relative inline-flex mb-6">
                  <div className="h-20 w-20 rounded-3xl bg-primary-50 flex items-center justify-center group-hover:bg-primary-100 transition-colors duration-300">
                    <Icon className="h-9 w-9 text-primary-400" />
                  </div>
                  <span className="absolute -top-2 -right-2 h-8 w-8 rounded-full bg-accent-400 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-accent-400/30">
                    {s.num}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{s.title}</h3>
                <p className="text-gray-500 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
