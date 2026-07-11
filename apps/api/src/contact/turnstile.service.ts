import { Injectable, BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface TurnstileResponse {
  success: boolean;
  'error-codes'?: string[];
}

@Injectable()
export class TurnstileService {
  private readonly logger = new Logger(TurnstileService.name);
  private readonly secretKey: string;

  constructor(config: ConfigService) {
    this.secretKey = config.get<string>('TURNSTILE_SECRET_KEY') ?? '';
  }

  async verify(token: string, ip?: string): Promise<void> {
    if (!this.secretKey) {
      if (process.env.NODE_ENV === 'production') {
        throw new InternalServerErrorException('TURNSTILE_SECRET_KEY is not configured');
      }
      return;
    }

    const formData = new URLSearchParams();
    formData.append('secret', this.secretKey);
    formData.append('response', token);
    if (ip) {
      formData.append('remoteip', ip);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });

    const result = (await response.json()) as TurnstileResponse;
    if (!result.success) {
      const codes = result['error-codes'] ?? [];
      this.logger.warn(`turnstile siteverify failed: ${codes.join(', ') || 'unknown'}`);
      throw new BadRequestException(`Turnstile verification failed: ${codes.join(', ') || 'unknown'}`);
    }
  }
}
