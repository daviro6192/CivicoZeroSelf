import { FieldDefine } from '../../decorators';

// --- CMS Page Response (legacy/list) ---

export class CmsPageResponseDto {
  @FieldDefine({ description: 'page slug', example: 'home' })
  slug: string;

  @FieldDefine({ description: 'page title', example: 'Civico Zero - Gestione Condominiale Intelligente' })
  title: string;

  @FieldDefine({ description: 'seo title', required: false })
  seoTitle?: string;

  @FieldDefine({ description: 'seo description', required: false })
  seoDescription?: string;

  @FieldDefine({ description: 'seo open graph image url', format: 'url', required: false })
  seoImage?: string;

  @FieldDefine({ description: 'page sections (portable text blocks)', required: false })
  sections?: Record<string, unknown>[];

  @FieldDefine({ description: 'last modification date', type: 'date' })
  updatedAt: string;
}

// --- CMS content (Sanity-driven) ---

export class CmsHeroStatDto {
  @FieldDefine({ description: 'stat value', example: '500+' })
  value: string;

  @FieldDefine({ description: 'stat label', example: 'studi attivi' })
  label: string;
}

export class CmsHomepageStepDto {
  @FieldDefine({ description: 'step number label', example: '01' })
  num: string;

  @FieldDefine({ description: 'icon name', example: 'rocket' })
  icon: string;

  @FieldDefine({ description: 'step title' })
  title: string;

  @FieldDefine({ description: 'step description' })
  description: string;
}

export class CmsHomepageDto {
  @FieldDefine({ description: 'hero tagline (eyebrow)', required: false })
  heroTagline?: string;

  @FieldDefine({ description: 'hero main title', required: false })
  heroTitle?: string;

  @FieldDefine({ description: 'hero accent (highlighted) part', required: false })
  heroTitleAccent?: string;

  @FieldDefine({ description: 'hero supporting copy', required: false })
  heroDescription?: string;

  @FieldDefine({ description: 'primary cta label', required: false })
  heroCtaPrimaryLabel?: string;

  @FieldDefine({ description: 'primary cta link', required: false })
  heroCtaPrimaryLink?: string;

  @FieldDefine({ description: 'secondary cta label', required: false })
  heroCtaSecondaryLabel?: string;

  @FieldDefine({ description: 'secondary cta link', required: false })
  heroCtaSecondaryLink?: string;

  @FieldDefine({ description: 'hero stats list', type: [CmsHeroStatDto], required: false })
  heroStats?: CmsHeroStatDto[];

  @FieldDefine({ description: 'steps section subtitle', required: false })
  stepsSubtitle?: string;

  @FieldDefine({ description: 'steps section title', required: false })
  stepsTitle?: string;

  @FieldDefine({ description: 'steps list', type: [CmsHomepageStepDto], required: false })
  steps?: CmsHomepageStepDto[];

  @FieldDefine({ description: 'features section subtitle', required: false })
  featuresSubtitle?: string;

  @FieldDefine({ description: 'features section title', required: false })
  featuresTitle?: string;

  @FieldDefine({ description: 'features section description', required: false })
  featuresDescription?: string;

  @FieldDefine({ description: 'platform section subtitle', required: false })
  platformSubtitle?: string;

  @FieldDefine({ description: 'platform section title', required: false })
  platformTitle?: string;

  @FieldDefine({ description: 'platform section description', required: false })
  platformDescription?: string;

  @FieldDefine({ description: 'studio block title', required: false })
  studioTitle?: string;

  @FieldDefine({ description: 'studio block description', required: false })
  studioDescription?: string;

  @FieldDefine({ description: 'studio bullets', type: ['string'], required: false })
  studioFeatures?: string[];

  @FieldDefine({ description: 'connect block title', required: false })
  connectTitle?: string;

  @FieldDefine({ description: 'connect block description', required: false })
  connectDescription?: string;

  @FieldDefine({ description: 'connect bullets', type: ['string'], required: false })
  connectFeatures?: string[];

  @FieldDefine({ description: 'testimonials section subtitle', required: false })
  testimonialsSubtitle?: string;

  @FieldDefine({ description: 'testimonials section title', required: false })
  testimonialsTitle?: string;

  @FieldDefine({ description: 'final cta title', required: false })
  ctaTitle?: string;

  @FieldDefine({ description: 'final cta description', required: false })
  ctaDescription?: string;

  @FieldDefine({ description: 'final cta primary label', required: false })
  ctaPrimaryLabel?: string;

  @FieldDefine({ description: 'final cta primary link', required: false })
  ctaPrimaryLink?: string;

  @FieldDefine({ description: 'final cta secondary label', required: false })
  ctaSecondaryLabel?: string;

  @FieldDefine({ description: 'final cta secondary link', required: false })
  ctaSecondaryLink?: string;
}

export class CmsSlugDto {
  @FieldDefine({ description: 'slug current value', example: 'home' })
  current: string;
}

export class CmsLandingPageDto {
  @FieldDefine({ description: 'page title' })
  title: string;

  @FieldDefine({ description: 'page slug', type: CmsSlugDto })
  slug: CmsSlugDto;

  @FieldDefine({ description: 'hero title', required: false })
  heroTitle?: string;

  @FieldDefine({ description: 'hero subtitle', required: false })
  heroSubtitle?: string;

  @FieldDefine({ description: 'hero cta label', required: false })
  heroCtaLabel?: string;

  @FieldDefine({ description: 'hero cta link', required: false })
  heroCtaLink?: string;

  @FieldDefine({ description: 'portable text body blocks', required: false })
  body?: unknown[];

  @FieldDefine({ description: 'seo title', required: false })
  seoTitle?: string;

  @FieldDefine({ description: 'seo description', required: false })
  seoDescription?: string;
}

export class CmsFeatureDto {
  @FieldDefine({ description: 'icon name' })
  icon: string;

  @FieldDefine({ description: 'feature title' })
  title: string;

  @FieldDefine({ description: 'feature description' })
  description: string;

  @FieldDefine({ description: 'tailwind color class' })
  color: string;

  @FieldDefine({ description: 'sort order', type: 'number' })
  order: number;
}

export class CmsTestimonialDto {
  @FieldDefine({ description: 'company name' })
  companyName: string;

  @FieldDefine({ description: 'city' })
  city: string;

  @FieldDefine({ description: 'testimonial quote' })
  quote: string;

  @FieldDefine({ description: 'managed buildings count', type: 'number' })
  buildingsCount: number;
}

export class CmsFaqDto {
  @FieldDefine({ description: 'question text' })
  question: string;

  @FieldDefine({ description: 'answer text' })
  answer: string;

  @FieldDefine({ description: 'category label' })
  category: string;

  @FieldDefine({ description: 'sort order', type: 'number' })
  order: number;
}

export class CmsWebinarDto {
  @FieldDefine({ description: 'webinar title' })
  title: string;

  @FieldDefine({ description: 'webinar description' })
  description: string;

  @FieldDefine({ description: 'webinar date (ISO)' })
  date: string;

  @FieldDefine({ description: 'webinar time' })
  time: string;

  @FieldDefine({ description: 'topic tag' })
  tag: string;

  @FieldDefine({ description: 'available seats', type: 'number' })
  seats: number;

  @FieldDefine({ description: 'attendees count', type: 'number' })
  attendees: number;

  @FieldDefine({ description: 'webinar status', values: ['upcoming', 'past'] as const })
  status: 'upcoming' | 'past';

  @FieldDefine({ description: 'recording url for past webinars', required: false })
  recordingUrl?: string;
}

export class CmsIncentivoDto {
  @FieldDefine({ description: 'incentive title' })
  title: string;

  @FieldDefine({ description: 'incentive description' })
  description: string;

  @FieldDefine({ description: 'percentage label', example: '50%' })
  percentage: string;

  @FieldDefine({ description: 'incentive status' })
  status: string;

  @FieldDefine({ description: 'deadline label' })
  deadline: string;

  @FieldDefine({ description: 'list of requirements', type: ['string'] })
  requirements: string[];

  @FieldDefine({ description: 'icon name' })
  icon: string;

  @FieldDefine({ description: 'sort order', type: 'number' })
  order: number;
}

export class CmsSubProcessorDto {
  @FieldDefine({ description: 'sub-processor name' })
  name: string;

  @FieldDefine({ description: 'service description' })
  service: string;

  @FieldDefine({ description: 'location/region' })
  location: string;

  @FieldDefine({ description: 'kind of data processed' })
  dataProcessed: string;

  @FieldDefine({ description: 'official website' })
  website: string;

  @FieldDefine({ description: 'sort order', type: 'number' })
  order: number;
}

export class CmsSiteSettingsDto {
  @FieldDefine({ description: 'site name', required: false })
  siteName?: string;

  @FieldDefine({ description: 'site tagline', required: false })
  tagline?: string;

  @FieldDefine({ description: 'primary cta label', required: false })
  primaryCtaLabel?: string;

  @FieldDefine({ description: 'primary cta link', required: false })
  primaryCtaLink?: string;

  @FieldDefine({ description: 'secondary cta label', required: false })
  secondaryCtaLabel?: string;

  @FieldDefine({ description: 'secondary cta link', required: false })
  secondaryCtaLink?: string;

  @FieldDefine({ description: 'footer description', required: false })
  footerDescription?: string;

  @FieldDefine({ description: 'contact email', required: false })
  contactEmail?: string;

  @FieldDefine({ description: 'contact phone', required: false })
  contactPhone?: string;

  @FieldDefine({ description: 'contact address', required: false })
  contactAddress?: string;

  @FieldDefine({ description: 'contact address detail', required: false })
  contactAddressDetail?: string;
}

export class CmsLegalPageDto {
  @FieldDefine({ description: 'page title' })
  title: string;

  @FieldDefine({ description: 'page slug', type: CmsSlugDto })
  slug: CmsSlugDto;

  @FieldDefine({ description: 'icon name', required: false })
  icon?: string;

  @FieldDefine({ description: 'page subtitle', required: false })
  subtitle?: string;

  @FieldDefine({ description: 'portable text body blocks' })
  body: unknown[];

  @FieldDefine({ description: 'last updated date' })
  lastUpdated: string;

  @FieldDefine({ description: 'document version' })
  version: string;
}

export class CmsPageRefDto {
  @FieldDefine({ description: 'sanity document id' })
  _id: string;

  @FieldDefine({ description: 'sanity document type' })
  _type: string;

  @FieldDefine({ description: 'page title' })
  title: string;

  @FieldDefine({ description: 'page slug', required: false })
  slug?: string;

  @FieldDefine({ description: 'last update timestamp (ISO)' })
  _updatedAt: string;
}
