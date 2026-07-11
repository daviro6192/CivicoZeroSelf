import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, Transporter } from 'nodemailer';

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType?: string;
}

export interface EmailPayload {
  to: string;
  subject: string;
  html: string;
  unsubscribeUrl?: string;
  attachments?: EmailAttachment[];
}

export interface StudioSmtpOverride {
  smtpHost: string;
  smtpPort: number;
  smtpUser?: string;
  smtpPassword?: string;
  senderEmail?: string;
  senderName?: string;
  useTls?: boolean;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly defaultTransporter: Transporter;
  private readonly defaultFrom: string;

  constructor(private readonly config: ConfigService) {
    this.defaultFrom = config.get<string>('SMTP_FROM') ?? 'noreply@civicozero.local';
    this.defaultTransporter = createTransport({
      host: config.get<string>('SMTP_HOST') ?? 'localhost',
      port: config.get<number>('SMTP_PORT') ?? 1025,
      auth: this.buildAuth(config),
    });
  }

  async send(payload: EmailPayload, studioSmtp?: StudioSmtpOverride): Promise<void> {
    const headers = this.buildUnsubscribeHeaders(payload.unsubscribeUrl);

    if (studioSmtp) {
      try {
        await this.sendWithStudioSmtp(payload, headers, studioSmtp);
        return;
      } catch (err) {
        this.logger.warn(
          `Studio SMTP send failed (${studioSmtp.smtpHost}), falling back to default: ${err instanceof Error ? err.message : 'unknown error'}`,
        );
      }
    }

    await this.defaultTransporter.sendMail({
      from: this.defaultFrom,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      headers,
      attachments: payload.attachments,
    });
  }

  private async sendWithStudioSmtp(
    payload: EmailPayload,
    headers: Record<string, string> | undefined,
    studioSmtp: StudioSmtpOverride,
  ): Promise<void> {
    const transporter = this.buildStudioTransporter(studioSmtp);
    const from = studioSmtp.senderName
      ? `"${studioSmtp.senderName}" <${studioSmtp.senderEmail ?? this.defaultFrom}>`
      : (studioSmtp.senderEmail ?? this.defaultFrom);
    await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      headers,
      attachments: payload.attachments,
    });
  }

  private buildUnsubscribeHeaders(unsubscribeUrl?: string): Record<string, string> | undefined {
    if (!unsubscribeUrl) {
      return undefined;
    }
    return {
      'List-Unsubscribe': `<${unsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    };
  }

  async testConnection(studioSmtp: StudioSmtpOverride): Promise<boolean> {
    const transporter = this.buildStudioTransporter(studioSmtp);
    await transporter.verify();
    return true;
  }

  private buildStudioTransporter(smtp: StudioSmtpOverride): Transporter {
    return createTransport({
      host: smtp.smtpHost,
      port: smtp.smtpPort,
      secure: smtp.useTls ?? true,
      auth: smtp.smtpUser && smtp.smtpPassword ? { user: smtp.smtpUser, pass: smtp.smtpPassword } : undefined,
    });
  }

  private buildAuth(config: ConfigService): { user: string; pass: string } | undefined {
    const user = config.get<string>('SMTP_USER');
    const pass = config.get<string>('SMTP_PASS');
    if (user && pass) {
      return { user, pass };
    }
    return undefined;
  }
}
