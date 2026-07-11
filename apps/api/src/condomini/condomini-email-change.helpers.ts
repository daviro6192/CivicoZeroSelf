import { ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { renderSimpleNotification } from '../email/templates/render';
import { loadStudioFooterInfo } from '../email/studio-info.helper';

export interface EmailChange {
  oldEmail: string;
  newEmail: string;
  studioId?: string | null;
}

export async function resolveEmailChange(
  prisma: PrismaService,
  nextEmail: string | undefined,
  currentEmail: string,
  userId: string,
): Promise<EmailChange | null> {
  if (nextEmail === undefined || nextEmail === currentEmail) {
    return null;
  }
  const existing = await prisma.client.user.findUnique({ where: { email: nextEmail } });
  if (existing && existing.id !== userId) {
    throw new ConflictException('DUPLICATE_ENTRY');
  }
  const owner = await prisma.client.user.findUnique({ where: { id: userId }, select: { studioId: true } });
  return { oldEmail: currentEmail, newEmail: nextEmail, studioId: owner?.studioId ?? null };
}

export async function sendEmailChangedNotifications(
  prisma: PrismaService,
  emailQueue: EmailQueueService,
  change: EmailChange,
): Promise<void> {
  const subject = 'Email del tuo account modificata';
  const studioInfo = await loadStudioFooterInfo(prisma, change.studioId);
  const oldHtml = await renderSimpleNotification({
    title: subject,
    body: `L'indirizzo email del tuo account CivicoZero è stato cambiato in ${change.newEmail}. Da ora userai ${change.newEmail} per accedere. Se non hai richiesto questa modifica contatta subito lo studio.`,
    studioInfo,
  });
  const newHtml = await renderSimpleNotification({
    title: subject,
    body: `Questo indirizzo è stato impostato come nuova email del tuo account CivicoZero. Da ora userai ${change.newEmail} per accedere.`,
    studioInfo,
  });
  await emailQueue.enqueue({
    to: change.oldEmail,
    subject,
    html: oldHtml,
    studioId: change.studioId ?? undefined,
    templateSlug: 'condomino_email_changed_old',
  });
  await emailQueue.enqueue({
    to: change.newEmail,
    subject,
    html: newHtml,
    studioId: change.studioId ?? undefined,
    templateSlug: 'condomino_email_changed_new',
  });
}
