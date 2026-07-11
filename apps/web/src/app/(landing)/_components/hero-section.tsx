import { type ReactElement } from 'react';
import Link from 'next/link';
import { ArrowRight, Globe, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface HeroProps {
  title: string;
  highlight: string;
  subtitle: string;
  badge: string;
}

function HeroCtas(): ReactElement {
  return (
    <>
      <div className="flex justify-center mb-4 animate-reveal-up" style={{ animationDelay: '250ms' }}>
        <Link
          href="/login"
          className="inline-block py-2 px-3 text-sm text-white/70 hover:text-white underline-offset-4 hover:underline"
        >
          Sei già registrato? Accedi
        </Link>
      </div>
      <div
        className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-20 animate-reveal-up"
        style={{ animationDelay: '300ms' }}
      >
        <Link href="/registrazione">
          <Button variant="accent" size="xl" className="gap-2.5 shadow-xl shadow-accent-400/30 text-base px-8">
            Inizia Gratis
            <ArrowRight className="h-5 w-5" />
          </Button>
        </Link>
        <Link href="/contattaci">
          <Button
            variant="ghost"
            size="xl"
            className="gap-2 text-white/70 hover:text-white hover:bg-white/10 text-base"
          >
            <Globe className="h-5 w-5" />
            Richiedi una Demo
          </Button>
        </Link>
      </div>
    </>
  );
}

export function HeroSection({ title, highlight, subtitle, badge }: HeroProps): ReactElement {
  return (
    <section className="relative overflow-hidden bg-primary-500 pt-32 pb-28 md:pt-44 md:pb-40">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-[700px] h-[700px] rounded-full bg-accent-400/[0.08] blur-3xl" />
        <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] rounded-full bg-primary-300/10 blur-3xl" />
      </div>

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="inline-flex items-center gap-2.5 bg-white/[0.08] backdrop-blur-sm border border-white/[0.12] rounded-full px-5 py-2 mb-10 animate-reveal-up">
          <Zap className="h-4 w-4 text-accent-300" />
          <span className="text-sm font-medium text-white/80">{badge}</span>
        </div>

        <h1
          className="text-4xl sm:text-6xl md:text-7xl lg:text-[5.5rem] font-extrabold text-white leading-[0.92] tracking-tight mb-8 animate-reveal-up break-words"
          style={{ animationDelay: '100ms' }}
        >
          {title}
          <br />
          <span className="bg-gradient-to-r from-accent-300 to-accent-400 bg-clip-text text-transparent">
            {highlight}
          </span>
        </h1>

        <p
          className="text-lg sm:text-xl text-primary-200 leading-relaxed max-w-2xl mx-auto mb-12 animate-reveal-up"
          style={{ animationDelay: '200ms' }}
        >
          {subtitle}
        </p>

        <HeroCtas />
      </div>
    </section>
  );
}
