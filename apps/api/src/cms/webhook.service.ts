import { Injectable, Logger, UnauthorizedException, RawBodyRequest } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Request } from 'express';
import { SanityService } from './sanity.service';

interface SanityWebhookBody {
  _type?: string;
  slug?: { current?: string };
}

@Injectable()
export class WebhookService {
  private readonly logger = new Logger(WebhookService.name);
  private readonly secret: string;

  constructor(
    private config: ConfigService,
    private sanity: SanityService,
  ) {
    this.secret = this.config.getOrThrow('SANITY_WEBHOOK_SECRET');
  }

  async handleWebhook(req: RawBodyRequest<Request>): Promise<{ ok: boolean }> {
    this.verifySignature(req);

    const body = req.body as SanityWebhookBody | undefined;
    const type = body?._type;
    const slug = body?.slug?.current;

    if (type) {
      await this.sanity.invalidateByType(type, slug);
    } else {
      await this.sanity.invalidateAll();
    }

    this.logger.log(`webhook processed, invalidated type: ${type ?? 'all'}`);
    return { ok: true };
  }

  private verifySignature(req: RawBodyRequest<Request>): void {
    const signature = req.headers['sanity-webhook-signature'] as string | undefined;
    if (!signature) {
      throw new UnauthorizedException('missing webhook signature');
    }

    const rawBody = req.rawBody;
    if (!rawBody) {
      throw new UnauthorizedException('raw body not available');
    }

    const expected = createHmac('sha256', this.secret).update(rawBody).digest('hex');

    const sigBuffer = Buffer.from(signature, 'utf8');
    const expBuffer = Buffer.from(expected, 'utf8');

    if (sigBuffer.length !== expBuffer.length || !timingSafeEqual(sigBuffer, expBuffer)) {
      throw new UnauthorizedException('invalid webhook signature');
    }
  }
}
