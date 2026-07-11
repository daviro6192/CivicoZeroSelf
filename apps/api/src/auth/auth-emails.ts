import { EmailQueueService } from '../email/email-queue.service';
import {
  renderEmail2faCode,
  renderEmailChange,
  renderEmailVerification,
  renderSecurityAlert,
  renderWelcomeRegistration,
} from '../email/templates/render';

export async function sendSecurityAlert(
  emailQueue: EmailQueueService,
  to: string,
  eventType: string,
  context?: { ipAddress?: string; userAgent?: string },
): Promise<void> {
  const html = await renderSecurityAlert({
    eventType,
    eventAt: new Date().toLocaleString('it-IT'),
    ipAddress: context?.ipAddress,
    userAgent: context?.userAgent,
    supportUrl: 'supporto@civicozero.app',
  });
  await emailQueue.enqueue({
    to,
    subject: `Avviso di sicurezza: ${eventType}`,
    html,
    templateSlug: 'security_alert',
  });
}

export async function sendWelcomeEmail(
  emailQueue: EmailQueueService,
  to: string,
  studioName: string,
  dashboardUrl: string,
): Promise<void> {
  const html = await renderWelcomeRegistration({ studioName, dashboardUrl });
  await emailQueue.enqueue({
    to,
    subject: 'Benvenuto in CivicoZero',
    html,
    templateSlug: 'welcome_registration',
  });
}

export async function sendEmailVerification(
  emailQueue: EmailQueueService,
  to: string,
  verifyUrl: string,
  expiresInHours: number,
): Promise<void> {
  const html = await renderEmailVerification({ verifyUrl, expiresInHours });
  await emailQueue.enqueue({
    to,
    subject: 'Conferma il tuo indirizzo email',
    html,
    templateSlug: 'email_verification',
  });
}

export interface EmailChangeNotice {
  emailQueue: EmailQueueService;
  to: string;
  confirmUrl: string;
  newEmail: string;
  expiresInHours: number;
}

export async function sendEmailChange(notice: EmailChangeNotice): Promise<void> {
  const { emailQueue, to, confirmUrl, newEmail, expiresInHours } = notice;
  const html = await renderEmailChange({ confirmUrl, newEmail, expiresInHours });
  await emailQueue.enqueue({
    to,
    subject: 'Conferma il cambio di indirizzo email',
    html,
    templateSlug: 'email_change',
  });
}

export async function sendEmail2faCode(
  emailQueue: EmailQueueService,
  to: string,
  code: string,
  expiresInMinutes: number,
): Promise<void> {
  const html = await renderEmail2faCode({ code, expiresInMinutes });
  await emailQueue.enqueue({
    to,
    subject: `Codice di accesso: ${code}`,
    html,
    templateSlug: 'email_2fa_code',
  });
}
