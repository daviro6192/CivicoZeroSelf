import { type ReactElement } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface CtaSectionProps {
  title?: string;
  description?: string;
  primaryLabel?: string;
  primaryLink?: string;
  secondaryLabel?: string;
  secondaryLink?: string;
}

export function CtaSection(props: CtaSectionProps): ReactElement {
  return (
    <section className="py-24 md:py-32 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700 rounded-[2rem] p-10 md:p-20 text-center overflow-hidden animate-reveal-up">
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent-400/10 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary-300/10 rounded-full translate-y-1/2 -translate-x-1/3 blur-2xl" />

          <div className="relative">
            <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-5 tracking-tight leading-tight">
              {props.title ?? (
                <>
                  Pronto a rivoluzionare
                  <br className="hidden sm:block" /> la tua gestione?
                </>
              )}
            </h2>
            <p className="text-lg text-primary-200 mb-10 max-w-lg mx-auto">
              {props.description ?? 'Inizia gratis, senza carta di credito. Passa a Pro quando vuoi.'}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href={props.primaryLink ?? '/registrazione'}>
                <Button variant="accent" size="xl" className="gap-2.5 shadow-xl shadow-accent-400/30 text-base px-8">
                  {props.primaryLabel ?? 'Inizia Gratis Ora'}
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
              <Link href={props.secondaryLink ?? '/contattaci'}>
                <Button variant="ghost" size="lg" className="text-white/70 hover:text-white hover:bg-white/10 gap-2">
                  {props.secondaryLabel ?? 'Parla con noi'}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
