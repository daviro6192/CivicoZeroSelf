import { Injectable, Inject, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SanityClient } from '@sanity/client';
import Redis from 'ioredis';
import {
  CmsHomepageDto,
  CmsFeatureDto,
  CmsTestimonialDto,
  CmsFaqDto,
  CmsWebinarDto,
  CmsIncentivoDto,
  CmsSubProcessorDto,
  CmsSiteSettingsDto,
  CmsLegalPageDto,
  CmsLandingPageDto,
  CmsPageRefDto,
} from '@civicozero/shared';
import { REDIS_CLIENT } from '../redis/redis.module';

const CACHE_PREFIX = 'cms:page:';
const PAGES_LIST_KEY = 'cms:pages';

const CK = {
  homepage: 'cms:homepage',
  features: 'cms:features',
  testimonials: 'cms:testimonials',
  faqs: 'cms:faqs',
  webinars: 'cms:webinars',
  webinarsUpcoming: 'cms:webinars:upcoming',
  webinarsPast: 'cms:webinars:past',
  incentivi: 'cms:incentivi',
  subProcessors: 'cms:sub-processors',
  siteSettings: 'cms:site-settings',
  legalPage: (slug: string): string => `cms:legal-page:${slug}`,
} as const;

const TYPE_CACHE_MAP: Record<string, string[]> = {
  homepage: [CK.homepage, PAGES_LIST_KEY],
  feature: [CK.features],
  testimonial: [CK.testimonials],
  faqItem: [CK.faqs],
  webinar: [CK.webinars, CK.webinarsUpcoming, CK.webinarsPast],
  incentivo: [CK.incentivi],
  subProcessor: [CK.subProcessors],
  siteSettings: [CK.siteSettings],
  landingPage: [PAGES_LIST_KEY],
  legalPage: [PAGES_LIST_KEY],
};

@Injectable()
export class SanityService implements OnModuleInit {
  private client: SanityClient;
  private readonly logger = new Logger(SanityService.name);

  constructor(
    private config: ConfigService,
    @Inject(REDIS_CLIENT) private redis: Redis,
  ) {
    this.client = createClient({
      projectId: this.config.getOrThrow('SANITY_PROJECT_ID'),
      dataset: this.config.get('SANITY_DATASET', 'production'),
      token: this.config.get('SANITY_API_TOKEN'),
      apiVersion: '2024-01-01',
      useCdn: false,
    });
  }

  async onModuleInit(): Promise<void> {
    await this.warmUpCache();
  }

  /* ── pages (existing) ── */

  async getPages(): Promise<CmsPageRefDto[]> {
    const cached = await this.redis.get(PAGES_LIST_KEY);
    if (cached) {
      const parsed = this.safeParse(cached, PAGES_LIST_KEY);
      if (parsed !== undefined) {
        this.logger.debug('cache hit: pages list');
        return parsed as CmsPageRefDto[];
      }
    }

    try {
      const pages = await this.fetchPageList();
      await this.redis.set(PAGES_LIST_KEY, JSON.stringify(pages));
      return pages;
    } catch (error) {
      this.logger.error('sanity fetch failed for pages list', error);
      return [];
    }
  }

  async getPageBySlug(slug: string): Promise<CmsLandingPageDto | null> {
    const cacheKey = `${CACHE_PREFIX}${slug}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      const parsed = this.safeParse(cached, cacheKey);
      if (parsed !== undefined) {
        this.logger.debug(`cache hit: ${slug}`);
        return parsed as CmsLandingPageDto;
      }
    }

    try {
      const page = await this.fetchPageFromSanity(slug);
      if (page) {
        await this.redis.set(cacheKey, JSON.stringify(page));
      }
      return page as CmsLandingPageDto | null;
    } catch (error) {
      this.logger.error(`sanity fetch failed for slug: ${slug}`, error);
      return null;
    }
  }

  /* ── content types ── */

  async getHomepage(): Promise<CmsHomepageDto | null> {
    return this.cachedFetch(CK.homepage, () =>
      this.client.fetch(`*[_type == "homepage"][0]`),
    ) as Promise<CmsHomepageDto | null>;
  }

  async getFeatures(): Promise<CmsFeatureDto[]> {
    return this.cachedFetchList(CK.features, () =>
      this.client.fetch(`*[_type == "feature"] | order(order asc)`),
    ) as Promise<CmsFeatureDto[]>;
  }

  async getTestimonials(): Promise<CmsTestimonialDto[]> {
    return this.cachedFetchList(CK.testimonials, () => this.client.fetch(`*[_type == "testimonial"]`)) as Promise<
      CmsTestimonialDto[]
    >;
  }

  async getFaqs(): Promise<CmsFaqDto[]> {
    return this.cachedFetchList(CK.faqs, () =>
      this.client.fetch(`*[_type == "faqItem"] | order(order asc)`),
    ) as Promise<CmsFaqDto[]>;
  }

  async getWebinars(status?: string): Promise<CmsWebinarDto[]> {
    if (status) {
      const key = status === 'upcoming' ? CK.webinarsUpcoming : CK.webinarsPast;
      return this.cachedFetchList(key, () =>
        this.client.fetch(`*[_type == "webinar" && status == $status] | order(date asc)`, { status }),
      ) as Promise<CmsWebinarDto[]>;
    }
    return this.cachedFetchList(CK.webinars, () =>
      this.client.fetch(`*[_type == "webinar"] | order(date asc)`),
    ) as Promise<CmsWebinarDto[]>;
  }

  async getIncentivi(): Promise<CmsIncentivoDto[]> {
    return this.cachedFetchList(CK.incentivi, () =>
      this.client.fetch(`*[_type == "incentivo"] | order(order asc)`),
    ) as Promise<CmsIncentivoDto[]>;
  }

  async getSubProcessors(): Promise<CmsSubProcessorDto[]> {
    return this.cachedFetchList(CK.subProcessors, () =>
      this.client.fetch(`*[_type == "subProcessor"] | order(order asc)`),
    ) as Promise<CmsSubProcessorDto[]>;
  }

  async getSiteSettings(): Promise<CmsSiteSettingsDto | null> {
    return this.cachedFetch(CK.siteSettings, () =>
      this.client.fetch(`*[_type == "siteSettings"][0]`),
    ) as Promise<CmsSiteSettingsDto | null>;
  }

  async getLegalPage(slug: string): Promise<CmsLegalPageDto | null> {
    return this.cachedFetch(CK.legalPage(slug), () =>
      this.client.fetch(`*[_type == "legalPage" && slug.current == $slug][0]`, { slug }),
    ) as Promise<CmsLegalPageDto | null>;
  }

  /* ── invalidation ── */

  async invalidateBySlug(slug: string): Promise<void> {
    await this.redis.del(`${CACHE_PREFIX}${slug}`);
    await this.redis.del(PAGES_LIST_KEY);
    this.logger.log(`cache invalidated: ${slug}`);
  }

  async invalidateByType(type: string, slug?: string): Promise<void> {
    const keys = TYPE_CACHE_MAP[type] ?? [];
    if (type === 'legalPage' && slug) {
      keys.push(CK.legalPage(slug));
      keys.push(`${CACHE_PREFIX}${slug}`);
    }
    if (type === 'landingPage' && slug) {
      keys.push(`${CACHE_PREFIX}${slug}`);
    }
    if (type === 'homepage') {
      keys.push(`${CACHE_PREFIX}home`);
    }
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
    this.logger.log(`cache invalidated for type: ${type}${slug ? `, slug: ${slug}` : ''}`);
  }

  async invalidateAll(): Promise<void> {
    const keys = await this.redis.keys('cms:*');
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
    this.logger.log('cache fully invalidated');
  }

  /* ── private helpers ── */

  private safeParse(raw: string, key: string): unknown {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      this.logger.warn(`corrupted cache value for key: ${key}, invalidating`);
      void this.redis.del(key);
      return undefined;
    }
  }

  private async cachedFetch(key: string, fetcher: () => Promise<unknown>): Promise<unknown> {
    const cached = await this.redis.get(key);
    if (cached) {
      const parsed = this.safeParse(cached, key);
      if (parsed !== undefined) {
        this.logger.debug(`cache hit: ${key}`);
        return parsed;
      }
    }
    try {
      const data = await fetcher();
      if (data) {
        await this.redis.set(key, JSON.stringify(data));
      }
      return data;
    } catch (error) {
      this.logger.error(`sanity fetch failed for key: ${key}`, error);
      return null;
    }
  }

  private async cachedFetchList(key: string, fetcher: () => Promise<unknown[]>): Promise<unknown[]> {
    const cached = await this.redis.get(key);
    if (cached) {
      const parsed = this.safeParse(cached, key);
      if (parsed !== undefined) {
        this.logger.debug(`cache hit: ${key}`);
        return parsed as unknown[];
      }
    }
    try {
      const data = await fetcher();
      await this.redis.set(key, JSON.stringify(data));
      return data;
    } catch (error) {
      this.logger.error(`sanity fetch failed for key: ${key}`, error);
      return [];
    }
  }

  private async warmUpCache(): Promise<void> {
    this.logger.log('warming up cms cache...');
    try {
      const pages = await this.fetchPageList();
      await this.redis.set(PAGES_LIST_KEY, JSON.stringify(pages));
      await this.cacheAllPages(pages);
      await Promise.all([
        this.getHomepage(),
        this.getFeatures(),
        this.getTestimonials(),
        this.getFaqs(),
        this.getWebinars(),
        this.getIncentivi(),
        this.getSubProcessors(),
        this.getSiteSettings(),
      ]);
      this.logger.log('cache warmed: all content types');
    } catch (error) {
      this.logger.warn('cache warm-up failed, will serve from sanity on demand', error);
    }
  }

  private async cacheAllPages(pages: CmsPageRefDto[]): Promise<void> {
    for (const page of pages) {
      const slug = page.slug ?? (page._type === 'homepage' ? 'home' : null);
      if (slug) {
        const full = await this.fetchPageFromSanity(slug);
        if (full) {
          await this.redis.set(`${CACHE_PREFIX}${slug}`, JSON.stringify(full));
        }
      }
    }
  }

  private async fetchPageList(): Promise<CmsPageRefDto[]> {
    return this.client.fetch<CmsPageRefDto[]>(
      `*[_type in ["homepage", "landingPage", "legalPage"]] | order(_updatedAt desc) {
        _id, _type, title, "slug": slug.current, _updatedAt
      }`,
    );
  }

  private async fetchPageFromSanity(slug: string): Promise<unknown> {
    if (slug === 'home') {
      return this.client.fetch(`*[_type == "homepage"][0] { _id, _type, title, _updatedAt, ... }`);
    }

    return this.client.fetch(
      `*[_type in ["landingPage", "legalPage"] && slug.current == $slug][0] {
        _id, _type, title, "slug": slug.current, _updatedAt, ...
      }`,
      { slug },
    );
  }
}
