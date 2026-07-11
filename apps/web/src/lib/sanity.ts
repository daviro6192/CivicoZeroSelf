import type {
  CmsHomepageDto,
  CmsLandingPageDto,
  CmsFeatureDto,
  CmsTestimonialDto,
  CmsFaqDto,
  CmsWebinarDto,
  CmsIncentivoDto,
  CmsSubProcessorDto,
  CmsSiteSettingsDto,
  CmsLegalPageDto,
} from '@civicozero/shared/dto/cms';

const API_BASE = process.env.API_URL ?? 'http://localhost:3000';
const ISR_REVALIDATE = 60;

export type CmsHomepage = CmsHomepageDto;
export type CmsHomepageStep = NonNullable<CmsHomepageDto['steps']>[number];
export type CmsLandingPage = CmsLandingPageDto;
export type CmsFeature = CmsFeatureDto;
export type CmsTestimonial = CmsTestimonialDto;
export type CmsFaq = CmsFaqDto;
export type CmsWebinar = CmsWebinarDto;
export type CmsIncentivo = CmsIncentivoDto;
export type CmsSubProcessor = CmsSubProcessorDto;
export type CmsSiteSettings = CmsSiteSettingsDto;
export type CmsLegalPage = CmsLegalPageDto;

async function cmsFetch<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_BASE}/api/v1/cms/${path}`, {
    next: { revalidate: ISR_REVALIDATE },
  });
  if (!res.ok) {
    return null;
  }
  return res.json() as Promise<T>;
}

async function cmsFetchList<T>(path: string): Promise<T[]> {
  const res = await fetch(`${API_BASE}/api/v1/cms/${path}`, {
    next: { revalidate: ISR_REVALIDATE },
  });
  if (!res.ok) {
    return [];
  }
  return res.json() as Promise<T[]>;
}

export async function fetchHomepage(): Promise<CmsHomepage | null> {
  return cmsFetch<CmsHomepage>('homepage');
}

export async function fetchFeatures(): Promise<CmsFeature[]> {
  return cmsFetchList<CmsFeature>('features');
}

export async function fetchTestimonials(): Promise<CmsTestimonial[]> {
  return cmsFetchList<CmsTestimonial>('testimonials');
}

export async function fetchFaqs(): Promise<CmsFaq[]> {
  return cmsFetchList<CmsFaq>('faqs');
}

export async function fetchWebinars(status?: 'upcoming' | 'past'): Promise<CmsWebinar[]> {
  const path = status ? `webinars?status=${status}` : 'webinars';
  return cmsFetchList<CmsWebinar>(path);
}

export async function fetchIncentivi(): Promise<CmsIncentivo[]> {
  return cmsFetchList<CmsIncentivo>('incentivi');
}

export async function fetchSubProcessors(): Promise<CmsSubProcessor[]> {
  return cmsFetchList<CmsSubProcessor>('sub-processors');
}

export async function fetchSiteSettings(): Promise<CmsSiteSettings | null> {
  return cmsFetch<CmsSiteSettings>('site-settings');
}

export async function fetchLegalPage(slug: string): Promise<CmsLegalPage | null> {
  return cmsFetch<CmsLegalPage>(`legal-pages/${slug}`);
}

export async function fetchPage(slug: string): Promise<CmsLandingPage | null> {
  return cmsFetch<CmsLandingPage>(`pages/${slug}`);
}
