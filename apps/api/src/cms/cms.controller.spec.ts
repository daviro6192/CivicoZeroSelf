import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { CmsController } from './cms.controller';
import { SanityService } from './sanity.service';
import { WebhookService } from './webhook.service';

const mockSanity = {
  getPages: jest.fn(),
  getPageBySlug: jest.fn(),
  getHomepage: jest.fn(),
  getFeatures: jest.fn(),
  getTestimonials: jest.fn(),
  getFaqs: jest.fn(),
  getWebinars: jest.fn(),
  getIncentivi: jest.fn(),
  getSubProcessors: jest.fn(),
  getSiteSettings: jest.fn(),
  getLegalPage: jest.fn(),
};

const mockWebhook = {
  handleWebhook: jest.fn(),
};

describe('CmsController', () => {
  let controller: CmsController;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CmsController],
      providers: [
        { provide: SanityService, useValue: mockSanity },
        { provide: WebhookService, useValue: mockWebhook },
      ],
    }).compile();

    controller = module.get(CmsController);
  });

  it('listPages returns pages from service', async () => {
    const pages = [{ _id: '1', title: 'Home' }];
    mockSanity.getPages.mockResolvedValue(pages);

    expect(await controller.listPages()).toEqual(pages);
  });

  it('getPage returns page by slug', async () => {
    const page = { title: 'Privacy' };
    mockSanity.getPageBySlug.mockResolvedValue(page);

    expect(await controller.getPage('privacy')).toEqual(page);
  });

  it('getPage throws 404 when page not found', async () => {
    mockSanity.getPageBySlug.mockResolvedValue(null);

    await expect(controller.getPage('missing')).rejects.toThrow(NotFoundException);
  });

  it('getHomepage returns homepage content', async () => {
    const hp = { heroTitle: 'Welcome' };
    mockSanity.getHomepage.mockResolvedValue(hp);

    expect(await controller.getHomepage()).toEqual(hp);
  });

  it('getFeatures returns features list', async () => {
    const features = [{ title: 'Dashboard' }];
    mockSanity.getFeatures.mockResolvedValue(features);

    expect(await controller.getFeatures()).toEqual(features);
  });

  it('getTestimonials returns testimonials', async () => {
    const data = [{ companyName: 'Test' }];
    mockSanity.getTestimonials.mockResolvedValue(data);

    expect(await controller.getTestimonials()).toEqual(data);
  });

  it('getFaqs returns faqs', async () => {
    const data = [{ question: 'How?' }];
    mockSanity.getFaqs.mockResolvedValue(data);

    expect(await controller.getFaqs()).toEqual(data);
  });

  it('getWebinars passes status query param', async () => {
    const data = [{ title: 'Webinar' }];
    mockSanity.getWebinars.mockResolvedValue(data);

    expect(await controller.getWebinars('upcoming')).toEqual(data);
    expect(mockSanity.getWebinars).toHaveBeenCalledWith('upcoming');
  });

  it('getWebinars works without status', async () => {
    mockSanity.getWebinars.mockResolvedValue([]);

    await controller.getWebinars();

    expect(mockSanity.getWebinars).toHaveBeenCalledWith(undefined);
  });

  it('getIncentivi returns incentivi', async () => {
    const data = [{ title: 'Superbonus' }];
    mockSanity.getIncentivi.mockResolvedValue(data);

    expect(await controller.getIncentivi()).toEqual(data);
  });

  it('getSubProcessors returns sub-processors', async () => {
    const data = [{ name: 'Vercel' }];
    mockSanity.getSubProcessors.mockResolvedValue(data);

    expect(await controller.getSubProcessors()).toEqual(data);
  });

  it('getSiteSettings returns site settings', async () => {
    const data = { siteName: 'CivicoZero' };
    mockSanity.getSiteSettings.mockResolvedValue(data);

    expect(await controller.getSiteSettings()).toEqual(data);
  });

  it('getLegalPage returns legal page by slug', async () => {
    const data = { title: 'Privacy Policy' };
    mockSanity.getLegalPage.mockResolvedValue(data);

    expect(await controller.getLegalPage('privacy')).toEqual(data);
  });

  it('getLegalPage throws 404 when not found', async () => {
    mockSanity.getLegalPage.mockResolvedValue(null);

    await expect(controller.getLegalPage('missing')).rejects.toThrow(NotFoundException);
  });
});
