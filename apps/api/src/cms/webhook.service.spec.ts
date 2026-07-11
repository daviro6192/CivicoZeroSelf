import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException, RawBodyRequest } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { Request } from 'express';
import { WebhookService } from './webhook.service';
import { SanityService } from './sanity.service';

const WEBHOOK_SECRET = 'test-webhook-secret';

const mockSanity = {
  invalidateBySlug: jest.fn(),
  invalidateByType: jest.fn(),
  invalidateAll: jest.fn(),
};

function createConfigService(): Partial<ConfigService> {
  return {
    get: jest.fn(),
    getOrThrow: jest.fn(() => WEBHOOK_SECRET),
  };
}

function createRequest(body: unknown): RawBodyRequest<Request> {
  const rawBody = Buffer.from(JSON.stringify(body));
  const signature = createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');

  return {
    body,
    rawBody,
    headers: { 'sanity-webhook-signature': signature },
  } as unknown as RawBodyRequest<Request>;
}

function createBadRequest(body: unknown): RawBodyRequest<Request> {
  const rawBody = Buffer.from(JSON.stringify(body));

  return {
    body,
    rawBody,
    headers: { 'sanity-webhook-signature': 'invalid-signature' },
  } as unknown as RawBodyRequest<Request>;
}

describe('WebhookService', () => {
  let service: WebhookService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WebhookService,
        { provide: ConfigService, useValue: createConfigService() },
        { provide: SanityService, useValue: mockSanity },
      ],
    }).compile();

    service = module.get(WebhookService);
  });

  it('invalidates by type and slug for landing page', async () => {
    const req = createRequest({
      _type: 'landingPage',
      slug: { current: 'privacy' },
    });

    const result = await service.handleWebhook(req);

    expect(result).toEqual({ ok: true });
    expect(mockSanity.invalidateByType).toHaveBeenCalledWith('landingPage', 'privacy');
  });

  it('invalidates by type for homepage', async () => {
    const req = createRequest({ _type: 'homepage' });

    await service.handleWebhook(req);

    expect(mockSanity.invalidateByType).toHaveBeenCalledWith('homepage', undefined);
  });

  it('invalidates by type for feature', async () => {
    const req = createRequest({ _type: 'feature' });

    await service.handleWebhook(req);

    expect(mockSanity.invalidateByType).toHaveBeenCalledWith('feature', undefined);
  });

  it('invalidates by type for testimonial', async () => {
    const req = createRequest({ _type: 'testimonial' });

    await service.handleWebhook(req);

    expect(mockSanity.invalidateByType).toHaveBeenCalledWith('testimonial', undefined);
  });

  it('invalidates by type for siteSettings', async () => {
    const req = createRequest({ _type: 'siteSettings' });

    await service.handleWebhook(req);

    expect(mockSanity.invalidateByType).toHaveBeenCalledWith('siteSettings', undefined);
  });

  it('invalidates all when no type is present', async () => {
    const req = createRequest({});

    await service.handleWebhook(req);

    expect(mockSanity.invalidateAll).toHaveBeenCalled();
  });

  it('rejects request with invalid signature', async () => {
    const req = createBadRequest({ _type: 'homepage' });

    await expect(service.handleWebhook(req)).rejects.toThrow(UnauthorizedException);
  });

  it('rejects request with missing signature', async () => {
    const req = {
      body: {},
      rawBody: Buffer.from('{}'),
      headers: {},
    } as unknown as RawBodyRequest<Request>;

    await expect(service.handleWebhook(req)).rejects.toThrow(UnauthorizedException);
  });
});
