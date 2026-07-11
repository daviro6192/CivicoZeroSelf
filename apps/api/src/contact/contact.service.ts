import { Injectable, Inject, HttpException, HttpStatus } from '@nestjs/common';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { renderContactNotification, renderContactConfirmation } from '../email/templates/render';
import { REDIS_CLIENT } from '../redis/redis.module';
import { TurnstileService } from './turnstile.service';

interface ContactInput {
  name: string;
  email: string;
  message: string;
  turnstileToken: string;
}

@Injectable()
export class ContactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailQueue: EmailQueueService,
    private readonly turnstile: TurnstileService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async submit(input: ContactInput, ip: string): Promise<{ message: string }> {
    await this.checkRateLimit(ip);
    await this.turnstile.verify(input.turnstileToken, ip);

    await this.prisma.client.contactRequest.create({
      data: {
        name: input.name,
        email: input.email,
        message: input.message,
        ip,
      },
    });

    const adminHtml = await renderContactNotification({
      senderName: input.name,
      senderEmail: input.email,
      message: input.message,
    });
    await this.emailQueue.enqueue({
      to: 'info@civicozero.app',
      subject: `Nuovo contatto da ${input.name}`,
      html: adminHtml,
      templateSlug: 'contact_notification',
    });

    const confirmationHtml = await renderContactConfirmation({ name: input.name });
    await this.emailQueue.enqueue({
      to: input.email,
      subject: 'Abbiamo ricevuto il tuo messaggio',
      html: confirmationHtml,
      templateSlug: 'contact_confirmation',
    });

    return { message: 'Contact request submitted' };
  }

  private async checkRateLimit(ip: string): Promise<void> {
    const key = `ratelimit:contact:${ip}`;
    const count = await this.redis.incr(key);

    if (count === 1) {
      await this.redis.expire(key, 60);
    }

    if (count > 3) {
      throw new HttpException('RATE_LIMITED', HttpStatus.TOO_MANY_REQUESTS);
    }
  }
}
