import { Controller, Param, Query, Req, RawBodyRequest, NotFoundException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  ControllerDefine,
  CmsPageResponseDto,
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
  CmsPageRefDto,
} from '@civicozero/shared';
import { Request } from 'express';
import { SanityService } from './sanity.service';
import { WebhookService } from './webhook.service';

@ApiTags('CMS')
@Controller('cms')
export class CmsController {
  constructor(
    private sanity: SanityService,
    private webhook: WebhookService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: 'pages',
    summary: 'list all cms pages',
    isPublic: true,
    response: CmsPageResponseDto,
    errors: [500],
  })
  async listPages(): Promise<CmsPageRefDto[]> {
    return this.sanity.getPages();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'pages/:slug',
    summary: 'get a single cms page by slug',
    isPublic: true,
    params: { slug: { type: 'string', description: 'page slug (e.g. "home", "privacy")' } },
    response: CmsLandingPageDto,
    errors: [404, 500],
  })
  async getPage(@Param('slug') slug: string): Promise<CmsLandingPageDto> {
    const page = await this.sanity.getPageBySlug(slug);
    if (!page) {
      throw new NotFoundException(`page not found: ${slug}`);
    }
    return page;
  }

  @ControllerDefine({
    method: 'GET',
    path: 'homepage',
    summary: 'get homepage content',
    isPublic: true,
    response: CmsHomepageDto,
    errors: [500],
  })
  async getHomepage(): Promise<CmsHomepageDto | null> {
    return this.sanity.getHomepage();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'features',
    summary: 'list all features',
    isPublic: true,
    response: CmsFeatureDto,
    errors: [500],
  })
  async getFeatures(): Promise<CmsFeatureDto[]> {
    return this.sanity.getFeatures();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'testimonials',
    summary: 'list all testimonials',
    isPublic: true,
    response: CmsTestimonialDto,
    errors: [500],
  })
  async getTestimonials(): Promise<CmsTestimonialDto[]> {
    return this.sanity.getTestimonials();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'faqs',
    summary: 'list all faq items',
    isPublic: true,
    response: CmsFaqDto,
    errors: [500],
  })
  async getFaqs(): Promise<CmsFaqDto[]> {
    return this.sanity.getFaqs();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'webinars',
    summary: 'list webinars, optionally filtered by status',
    isPublic: true,
    query: { status: { type: 'string', required: false, description: 'upcoming or past' } },
    response: CmsWebinarDto,
    errors: [500],
  })
  async getWebinars(@Query('status') status?: string): Promise<CmsWebinarDto[]> {
    return this.sanity.getWebinars(status);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'incentivi',
    summary: 'list all incentivi',
    isPublic: true,
    response: CmsIncentivoDto,
    errors: [500],
  })
  async getIncentivi(): Promise<CmsIncentivoDto[]> {
    return this.sanity.getIncentivi();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'sub-processors',
    summary: 'list all sub-processors',
    isPublic: true,
    response: CmsSubProcessorDto,
    errors: [500],
  })
  async getSubProcessors(): Promise<CmsSubProcessorDto[]> {
    return this.sanity.getSubProcessors();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'site-settings',
    summary: 'get global site settings',
    isPublic: true,
    response: CmsSiteSettingsDto,
    errors: [500],
  })
  async getSiteSettings(): Promise<CmsSiteSettingsDto | null> {
    return this.sanity.getSiteSettings();
  }

  @ControllerDefine({
    method: 'GET',
    path: 'legal-pages/:slug',
    summary: 'get a legal page by slug',
    isPublic: true,
    params: { slug: { type: 'string', description: 'legal page slug (e.g. "privacy", "terms")' } },
    response: CmsLegalPageDto,
    errors: [404, 500],
  })
  async getLegalPage(@Param('slug') slug: string): Promise<CmsLegalPageDto> {
    const page = await this.sanity.getLegalPage(slug);
    if (!page) {
      throw new NotFoundException(`legal page not found: ${slug}`);
    }
    return page;
  }

  @ControllerDefine({
    method: 'POST',
    path: 'webhook',
    summary: 'sanity webhook for cache invalidation',
    isPublic: true,
    responseStatus: 200,
    errors: [401, 500],
  })
  async handleWebhook(@Req() req: RawBodyRequest<Request>): Promise<{ ok: boolean }> {
    return this.webhook.handleWebhook(req);
  }
}
