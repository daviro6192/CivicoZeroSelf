import { type ReactElement } from 'react';
import { Badge } from '@/components/ui/badge';

interface Testimonial {
  name: string;
  city: string;
  text: string;
  buildings: number;
}

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
  subtitle?: string;
  title?: string;
}

function StarRating(): ReactElement {
  return (
    <div className="flex items-center gap-1 mb-4">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} className="h-4 w-4 text-warning-500 fill-current" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

export function TestimonialsSection({ testimonials, subtitle, title }: TestimonialsSectionProps): ReactElement {
  return (
    <section className="py-24 md:py-32 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 animate-reveal-up">
          <p className="text-sm font-semibold text-accent-400 uppercase tracking-widest mb-3">
            {subtitle ?? 'Testimonianze'}
          </p>
          <h2 className="text-3xl md:text-5xl font-extrabold text-gray-900 tracking-tight">
            {title ?? 'Chi ci ha scelto'}
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <div
              key={t.name}
              className="bg-white rounded-2xl p-6 border border-gray-100 h-full flex flex-col animate-reveal-up"
              style={{ animationDelay: `${String((i + 1) * 100)}ms` }}
            >
              <StarRating />
              <p className="text-sm text-gray-600 leading-relaxed mb-6 flex-1">&quot;{t.text}&quot;</p>
              <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-gray-900 break-words">{t.name}</p>
                  <p className="text-xs text-gray-500">{t.city}</p>
                </div>
                <Badge variant="primary" className="shrink-0 whitespace-nowrap">
                  {String(t.buildings)} immobili
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
