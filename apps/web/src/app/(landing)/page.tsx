import { type ReactElement } from 'react';
import {
  type LucideIcon,
  LayoutDashboard,
  FolderOpen,
  Calculator,
  MessageSquare,
  Sparkles,
  Shield,
  Wrench,
  Users,
  Building2,
  Home as HomeIcon,
  UserPlus,
  BarChart3,
  Bell,
  Zap,
  Globe,
} from 'lucide-react';
import {
  fetchHomepage,
  fetchFeatures,
  fetchTestimonials,
  type CmsFeature,
  type CmsTestimonial,
  type CmsHomepage,
} from '@/lib/sanity';
import { HeroSection } from './_components/hero-section';
import { StepsSection } from './_components/steps-section';
import { FeaturesSection } from './_components/features-section';
import { PlatformSection, type PlatformSectionProps } from './_components/platform-section';
import { TestimonialsSection } from './_components/testimonials-section';
import { CtaSection, type CtaSectionProps } from './_components/cta-section';

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  FolderOpen,
  Calculator,
  MessageSquare,
  Sparkles,
  Shield,
  Wrench,
  Users,
  Building2,
  Home: HomeIcon,
  UserPlus,
  BarChart3,
  Bell,
  Zap,
  Globe,
};

const defaultFeatures: CmsFeature[] = [
  {
    icon: 'LayoutDashboard',
    title: 'Dashboard Intelligente',
    description: 'KPI in tempo reale, grafici interattivi e agenda prioritizzata.',
    color: 'bg-primary-500',
    order: 0,
  },
  {
    icon: 'Calculator',
    title: 'Contabilita Automatica',
    description: 'Bilanci, rate, ripartizione spese e analisi estratti conto.',
    color: 'bg-accent-400',
    order: 1,
  },
  {
    icon: 'FolderOpen',
    title: 'Archivio Digitale',
    description: 'Documenti categorizzati e sempre accessibili da qualsiasi dispositivo.',
    color: 'bg-info-500',
    order: 2,
  },
  {
    icon: 'MessageSquare',
    title: 'Ticketing Integrato',
    description: 'Segnalazioni gestite con workflow automatizzati e notifiche.',
    color: 'bg-success-500',
    order: 3,
  },
  {
    icon: 'Sparkles',
    title: 'AI che Lavora per Te',
    description: 'Categorizzazione documenti, analisi bilanci e sommari automatici.',
    color: 'bg-warning-500',
    order: 4,
  },
  {
    icon: 'Users',
    title: 'Assemblee Digitali',
    description: 'Convocazioni, quorum in tempo reale, delibere e verbali.',
    color: 'bg-primary-400',
    order: 5,
  },
  {
    icon: 'Wrench',
    title: 'Manutenzioni',
    description: 'Pianificazione, assegnazione fornitori e tracking costi.',
    color: 'bg-accent-500',
    order: 6,
  },
  {
    icon: 'Shield',
    title: 'Sicurezza Totale',
    description: 'Crittografia, 2FA, GDPR compliant, backup giornalieri.',
    color: 'bg-gray-700',
    order: 7,
  },
];

const defaultTestimonials: CmsTestimonial[] = [
  {
    companyName: 'Studio Rossi & Partners',
    city: 'Milano',
    quote: 'Da quando usiamo Civico Zero abbiamo dimezzato il tempo di gestione amministrativa.',
    buildingsCount: 15,
  },
  {
    companyName: 'Gestioni Immobiliari Verdi',
    city: 'Roma',
    quote:
      "L'AI per gli estratti conto ci ha cambiato la vita. Quello che prima richiedeva ore ora si fa in pochi minuti.",
    buildingsCount: 8,
  },
  {
    companyName: 'Amministrazioni Napoli Sud',
    city: 'Napoli',
    quote: 'Il portale Connect ha rivoluzionato il rapporto con i condomini. Meno telefonate, più efficienza.',
    buildingsCount: 22,
  },
];

function mapFeatures(cms: CmsFeature[] | null): { icon: LucideIcon; title: string; desc: string; color: string }[] {
  const source = cms?.length ? cms : defaultFeatures;
  return source.map((f) => ({
    icon: iconMap[f.icon] ?? LayoutDashboard,
    title: f.title,
    desc: f.description,
    color: f.color,
  }));
}

interface MappedTestimonial {
  name: string;
  city: string;
  text: string;
  buildings: number;
}

function mapTestimonials(cms: CmsTestimonial[] | null): MappedTestimonial[] {
  const source = cms?.length ? cms : defaultTestimonials;
  return source.map((t) => ({
    name: t.companyName,
    city: t.city,
    text: t.quote,
    buildings: t.buildingsCount,
  }));
}

const defaultHero = {
  title: 'Gestione condominiale',
  highlight: 'senza compromessi',
  subtitle:
    'Trasparente, automatizzata e partecipativa.\nUn ecosistema digitale completo per amministratori e condomini.',
  badge: 'La piattaforma condominiale di nuova generazione',
};

function buildHeroProps(hp: CmsHomepage | null): { title: string; highlight: string; subtitle: string; badge: string } {
  return {
    title: hp?.heroTitle ?? defaultHero.title,
    highlight: hp?.heroTitleAccent ?? defaultHero.highlight,
    subtitle: hp?.heroDescription ?? defaultHero.subtitle,
    badge: hp?.heroTagline ?? defaultHero.badge,
  };
}

function buildCtaProps(hp: CmsHomepage | null): CtaSectionProps {
  return {
    title: hp?.ctaTitle,
    description: hp?.ctaDescription,
    primaryLabel: hp?.ctaPrimaryLabel,
    primaryLink: hp?.ctaPrimaryLink,
    secondaryLabel: hp?.ctaSecondaryLabel,
    secondaryLink: hp?.ctaSecondaryLink,
  };
}

function buildPlatformProps(hp: CmsHomepage | null): PlatformSectionProps {
  return {
    subtitle: hp?.platformSubtitle,
    title: hp?.platformTitle,
    description: hp?.platformDescription,
    studioTitle: hp?.studioTitle,
    studioDescription: hp?.studioDescription,
    studioFeatures: hp?.studioFeatures,
    connectTitle: hp?.connectTitle,
    connectDescription: hp?.connectDescription,
    connectFeatures: hp?.connectFeatures,
  };
}

export default async function LandingPage(): Promise<ReactElement> {
  const [homepage, cmsFeatures, cmsTestimonials] = await Promise.all([
    fetchHomepage().catch(() => null),
    fetchFeatures().catch(() => null),
    fetchTestimonials().catch(() => null),
  ]);

  return (
    <div className="flex flex-col bg-white font-display">
      <HeroSection {...buildHeroProps(homepage)} />
      <PlatformSection {...buildPlatformProps(homepage)} />
      <StepsSection subtitle={homepage?.stepsSubtitle} title={homepage?.stepsTitle} steps={homepage?.steps} />
      <FeaturesSection
        features={mapFeatures(cmsFeatures)}
        subtitle={homepage?.featuresSubtitle}
        title={homepage?.featuresTitle}
        description={homepage?.featuresDescription}
      />
      <TestimonialsSection
        testimonials={mapTestimonials(cmsTestimonials)}
        subtitle={homepage?.testimonialsSubtitle}
        title={homepage?.testimonialsTitle}
      />
      <CtaSection {...buildCtaProps(homepage)} />
    </div>
  );
}
