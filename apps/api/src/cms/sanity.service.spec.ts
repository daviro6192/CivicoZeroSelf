import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { SanityService } from './sanity.service';
import { REDIS_CLIENT } from '../redis/redis.module';

const mockRedis = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  keys: jest.fn(),
};

const mockSanityFetch = jest.fn();

jest.mock('@sanity/client', () => ({
  createClient: (): { fetch: jest.Mock } => ({ fetch: mockSanityFetch }),
}));

function createConfigService(): ConfigService {
  const values: Record<string, string> = {
    SANITY_PROJECT_ID: 'test-project',
    SANITY_DATASET: 'production',
    SANITY_API_TOKEN: 'test-token',
  };
  return {
    get: jest.fn((...args: unknown[]) => values[args[0] as string] ?? args[1]),
    getOrThrow: jest.fn((...args: unknown[]) => {
      const val = values[args[0] as string];
      if (!val) {
        throw new Error(`missing ${String(args[0])}`);
      }
      return val;
    }),
  } as unknown as ConfigService;
}

describe('SanityService', () => {
  let service: SanityService;

  beforeEach(async () => {
    jest.clearAllMocks();
    mockSanityFetch.mockResolvedValue([]);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SanityService,
        { provide: ConfigService, useValue: createConfigService() },
        { provide: REDIS_CLIENT, useValue: mockRedis },
      ],
    }).compile();

    service = module.get(SanityService);
  });

  describe('getPages', () => {
    it('returns cached pages on cache hit', async () => {
      const pages = [{ _id: '1', title: 'Home' }];
      mockRedis.get.mockResolvedValue(JSON.stringify(pages));

      const result = await service.getPages();

      expect(result).toEqual(pages);
      expect(mockSanityFetch).not.toHaveBeenCalled();
    });

    it('fetches from sanity on cache miss and caches result', async () => {
      const pages = [{ _id: '1', title: 'Home', _type: 'homepage' }];
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockResolvedValue(pages);

      const result = await service.getPages();

      expect(result).toEqual(pages);
      expect(mockRedis.set).toHaveBeenCalledWith('cms:pages', JSON.stringify(pages));
    });

    it('returns empty array when sanity is down and cache is empty', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockRejectedValue(new Error('network error'));

      const result = await service.getPages();

      expect(result).toEqual([]);
    });
  });

  describe('getPageBySlug', () => {
    it('returns cached page on cache hit', async () => {
      const page = { _id: '1', title: 'Home', _type: 'homepage' };
      mockRedis.get.mockResolvedValue(JSON.stringify(page));

      const result = await service.getPageBySlug('home');

      expect(result).toEqual(page);
      expect(mockSanityFetch).not.toHaveBeenCalled();
    });

    it('fetches from sanity on cache miss and caches result', async () => {
      const page = { _id: '1', title: 'Privacy', slug: 'privacy' };
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockResolvedValue(page);

      const result = await service.getPageBySlug('privacy');

      expect(result).toEqual(page);
      expect(mockRedis.set).toHaveBeenCalledWith('cms:page:privacy', JSON.stringify(page));
    });

    it('returns null when sanity is down and cache is empty', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockRejectedValue(new Error('network error'));

      const result = await service.getPageBySlug('home');

      expect(result).toBeNull();
    });
  });

  describe('getHomepage', () => {
    it('returns cached homepage on cache hit', async () => {
      const hp = { heroTitle: 'Welcome' };
      mockRedis.get.mockResolvedValue(JSON.stringify(hp));

      const result = await service.getHomepage();

      expect(result).toEqual(hp);
      expect(mockSanityFetch).not.toHaveBeenCalled();
    });

    it('fetches from sanity on cache miss', async () => {
      const hp = { heroTitle: 'Welcome' };
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockResolvedValue(hp);

      const result = await service.getHomepage();

      expect(result).toEqual(hp);
      expect(mockRedis.set).toHaveBeenCalledWith('cms:homepage', JSON.stringify(hp));
    });

    it('returns null when sanity is down', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockRejectedValue(new Error('down'));

      const result = await service.getHomepage();

      expect(result).toBeNull();
    });
  });

  describe('getFeatures', () => {
    it('returns cached features on cache hit', async () => {
      const features = [{ title: 'Dashboard' }];
      mockRedis.get.mockResolvedValue(JSON.stringify(features));

      const result = await service.getFeatures();

      expect(result).toEqual(features);
    });

    it('returns empty array on failure', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockRejectedValue(new Error('down'));

      const result = await service.getFeatures();

      expect(result).toEqual([]);
    });
  });

  describe('getTestimonials', () => {
    it('returns cached testimonials', async () => {
      const data = [{ companyName: 'Test Corp' }];
      mockRedis.get.mockResolvedValue(JSON.stringify(data));

      const result = await service.getTestimonials();

      expect(result).toEqual(data);
    });
  });

  describe('getFaqs', () => {
    it('returns cached faqs', async () => {
      const data = [{ question: 'How?' }];
      mockRedis.get.mockResolvedValue(JSON.stringify(data));

      const result = await service.getFaqs();

      expect(result).toEqual(data);
    });
  });

  describe('getWebinars', () => {
    it('fetches all webinars without status filter', async () => {
      const data = [{ title: 'Webinar 1' }];
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockResolvedValue(data);

      const result = await service.getWebinars();

      expect(result).toEqual(data);
      expect(mockRedis.set).toHaveBeenCalledWith('cms:webinars', JSON.stringify(data));
    });

    it('fetches upcoming webinars with status filter', async () => {
      const data = [{ title: 'Upcoming' }];
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockResolvedValue(data);

      const result = await service.getWebinars('upcoming');

      expect(result).toEqual(data);
      expect(mockRedis.set).toHaveBeenCalledWith('cms:webinars:upcoming', JSON.stringify(data));
    });
  });

  describe('getIncentivi', () => {
    it('returns cached incentivi', async () => {
      const data = [{ title: 'Superbonus' }];
      mockRedis.get.mockResolvedValue(JSON.stringify(data));

      const result = await service.getIncentivi();

      expect(result).toEqual(data);
    });
  });

  describe('getSubProcessors', () => {
    it('returns cached sub-processors', async () => {
      const data = [{ name: 'Vercel' }];
      mockRedis.get.mockResolvedValue(JSON.stringify(data));

      const result = await service.getSubProcessors();

      expect(result).toEqual(data);
    });
  });

  describe('getSiteSettings', () => {
    it('returns cached site settings', async () => {
      const data = { siteName: 'CivicoZero' };
      mockRedis.get.mockResolvedValue(JSON.stringify(data));

      const result = await service.getSiteSettings();

      expect(result).toEqual(data);
    });

    it('returns null on failure', async () => {
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockRejectedValue(new Error('down'));

      const result = await service.getSiteSettings();

      expect(result).toBeNull();
    });
  });

  describe('getLegalPage', () => {
    it('returns cached legal page', async () => {
      const data = { title: 'Privacy Policy' };
      mockRedis.get.mockResolvedValue(JSON.stringify(data));

      const result = await service.getLegalPage('privacy');

      expect(result).toEqual(data);
    });

    it('fetches from sanity on cache miss', async () => {
      const data = { title: 'Privacy Policy' };
      mockRedis.get.mockResolvedValue(null);
      mockSanityFetch.mockResolvedValue(data);

      const result = await service.getLegalPage('privacy');

      expect(result).toEqual(data);
      expect(mockRedis.set).toHaveBeenCalledWith('cms:legal-page:privacy', JSON.stringify(data));
    });
  });

  describe('resilience: sanity down + cache populated', () => {
    it('serves pages from cache when sanity is unreachable', async () => {
      const pages = [{ _id: '1', title: 'Home' }];
      mockRedis.get.mockResolvedValue(JSON.stringify(pages));

      const result = await service.getPages();

      expect(result).toEqual(pages);
      expect(mockSanityFetch).not.toHaveBeenCalled();
    });

    it('serves single page from cache when sanity is unreachable', async () => {
      const page = { _id: '1', title: 'Home' };
      mockRedis.get.mockResolvedValue(JSON.stringify(page));

      const result = await service.getPageBySlug('home');

      expect(result).toEqual(page);
      expect(mockSanityFetch).not.toHaveBeenCalled();
    });
  });

  describe('corrupted cache recovery', () => {
    it('getPages invalidates key and re-fetches on corrupted cache', async () => {
      const pages = [{ _id: '1', title: 'Home', _type: 'homepage' }];
      mockRedis.get.mockResolvedValue('not-valid-json{{{');
      mockSanityFetch.mockResolvedValue(pages);

      const result = await service.getPages();

      expect(mockRedis.del).toHaveBeenCalledWith('cms:pages');
      expect(result).toEqual(pages);
    });

    it('getPageBySlug invalidates key and re-fetches on corrupted cache', async () => {
      const page = { _id: '1', title: 'Home' };
      mockRedis.get.mockResolvedValue('broken');
      mockSanityFetch.mockResolvedValue(page);

      const result = await service.getPageBySlug('home');

      expect(mockRedis.del).toHaveBeenCalledWith('cms:page:home');
      expect(result).toEqual(page);
    });

    it('cachedFetch invalidates key and re-fetches on corrupted cache', async () => {
      const hp = { heroTitle: 'Welcome' };
      mockRedis.get.mockResolvedValue('%%%');
      mockSanityFetch.mockResolvedValue(hp);

      const result = await service.getHomepage();

      expect(mockRedis.del).toHaveBeenCalledWith('cms:homepage');
      expect(result).toEqual(hp);
    });

    it('cachedFetchList invalidates key and re-fetches on corrupted cache', async () => {
      const features = [{ title: 'Dashboard' }];
      mockRedis.get.mockResolvedValue('{{broken}}');
      mockSanityFetch.mockResolvedValue(features);

      const result = await service.getFeatures();

      expect(mockRedis.del).toHaveBeenCalledWith('cms:features');
      expect(result).toEqual(features);
    });
  });

  describe('invalidation', () => {
    it('invalidateBySlug deletes page cache and pages list', async () => {
      await service.invalidateBySlug('privacy');

      expect(mockRedis.del).toHaveBeenCalledWith('cms:page:privacy');
      expect(mockRedis.del).toHaveBeenCalledWith('cms:pages');
    });

    it('invalidateByType deletes correct keys for feature type', async () => {
      await service.invalidateByType('feature');

      expect(mockRedis.del).toHaveBeenCalledWith('cms:features');
    });

    it('invalidateByType deletes homepage and page cache for homepage type', async () => {
      await service.invalidateByType('homepage');

      expect(mockRedis.del).toHaveBeenCalledWith('cms:homepage', 'cms:pages', 'cms:page:home');
    });

    it('invalidateByType deletes all webinar caches for webinar type', async () => {
      await service.invalidateByType('webinar');

      expect(mockRedis.del).toHaveBeenCalledWith('cms:webinars', 'cms:webinars:upcoming', 'cms:webinars:past');
    });

    it('invalidateByType deletes legal page cache with slug', async () => {
      await service.invalidateByType('legalPage', 'privacy');

      expect(mockRedis.del).toHaveBeenCalledWith('cms:pages', 'cms:legal-page:privacy', 'cms:page:privacy');
    });

    it('invalidateAll deletes all cms keys', async () => {
      mockRedis.keys.mockResolvedValue(['cms:page:home', 'cms:homepage', 'cms:features']);

      await service.invalidateAll();

      expect(mockRedis.del).toHaveBeenCalledWith('cms:page:home', 'cms:homepage', 'cms:features');
    });
  });
});
