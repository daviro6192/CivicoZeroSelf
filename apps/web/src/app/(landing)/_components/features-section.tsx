import { type ReactElement } from 'react';
import { type LucideIcon } from 'lucide-react';

interface Feature {
  icon: LucideIcon;
  title: string;
  desc: string;
  color: string;
}

interface FeaturesSectionProps {
  features: Feature[];
  subtitle?: string;
  title?: string;
  description?: string;
}

export function FeaturesSection({ features, subtitle, title, description }: FeaturesSectionProps): ReactElement {
  return (
    <section className="py-24 md:py-32 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 animate-reveal-up">
          <p className="text-sm font-semibold text-accent-400 uppercase tracking-widest mb-3">
            {subtitle ?? 'Funzionalita'}
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">
            {title ?? 'Tutto. In un unico posto.'}
          </h2>
          <p className="text-lg text-gray-500 max-w-xl mx-auto">
            {description ?? '20 moduli integrati per ogni aspetto della gestione condominiale.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {features.map((f, i) => (
            <div
              key={f.title}
              className="bg-white rounded-2xl p-6 border border-gray-100 hover:border-gray-200 hover:shadow-lg transition-all duration-300 group h-full animate-reveal-up"
              style={{ animationDelay: `${String(Math.min(i + 1, 7) * 100)}ms` }}
            >
              <div
                className={`h-12 w-12 rounded-2xl ${f.color} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300`}
              >
                <f.icon className="h-6 w-6 text-white" />
              </div>
              <h3 className="text-base font-bold text-gray-900 mb-2">{f.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
