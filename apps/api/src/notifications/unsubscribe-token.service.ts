import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import { NOTIFICATION_TYPES, NotificationType } from '@civicozero/shared';

export interface UnsubscribePayload {
  userId: string;
  notificationType: NotificationType;
}

const SEPARATOR = '.';

@Injectable()
export class UnsubscribeTokenService {
  private readonly secret: string;
  private readonly appUrl: string;

  constructor(config: ConfigService) {
    this.secret = config.getOrThrow<string>('JWT_SECRET');
    this.appUrl = config.getOrThrow<string>('APP_URL');
  }

  generate(userId: string, notificationType: NotificationType): string {
    const payload = `${userId}:${notificationType}`;
    const encodedPayload = Buffer.from(payload).toString('base64url');
    const signature = this.sign(encodedPayload);
    return `${encodedPayload}${SEPARATOR}${signature}`;
  }

  buildUrl(userId: string, notificationType: NotificationType): string {
    const token = this.generate(userId, notificationType);
    return `${this.appUrl}/api/v1/notifications/preferences/unsubscribe?token=${encodeURIComponent(token)}`;
  }

  verify(token: string): UnsubscribePayload | null {
    const parts = token.split(SEPARATOR);
    if (parts.length !== 2) {
      return null;
    }
    const [encodedPayload, providedSignature] = parts;
    if (!encodedPayload || !providedSignature) {
      return null;
    }

    const expectedSignature = this.sign(encodedPayload);
    if (!this.constantTimeEqual(providedSignature, expectedSignature)) {
      return null;
    }

    let decoded: string;
    try {
      decoded = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    } catch {
      return null;
    }

    const [userId, notificationType] = decoded.split(':');
    if (!userId || !notificationType) {
      return null;
    }
    if (!NOTIFICATION_TYPES.includes(notificationType as NotificationType)) {
      return null;
    }

    return { userId, notificationType: notificationType as NotificationType };
  }

  private sign(encodedPayload: string): string {
    return createHmac('sha256', this.secret).update(encodedPayload).digest('base64url');
  }

  private constantTimeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) {
      return false;
    }
    return timingSafeEqual(bufA, bufB);
  }
}
