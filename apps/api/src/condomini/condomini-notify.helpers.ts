import { renderCondominoInvite, renderSimpleNotification } from '../email/templates/render';
import type { EmailQueueService } from '../email/email-queue.service';

export interface CondominoInviteEmail {
  email: string;
  token: string;
  buildingName: string;
  qrCode?: string;
}

/**
 * Send the activation invite (contains the activation link) for accounts that
 * still need to complete their onboarding.
 */
export async function sendCondominoInviteEmail(
  emailQueue: EmailQueueService,
  appUrl: string,
  input: CondominoInviteEmail,
): Promise<void> {
  const activationUrl = `${appUrl}/activate?token=${input.token}`;
  const html = await renderCondominoInvite({ activationUrl, qrCodeDataUrl: input.qrCode });
  await emailQueue.enqueue({
    to: input.email,
    subject: `Invito CivicoZero - ${input.buildingName}`,
    html,
    templateSlug: 'condomino_invite',
  });
}

/**
 * Notify an already active account that it has been linked to a new building.
 * Best effort: enqueue returns null when the address is suppressed.
 */
export async function sendBuildingLinkedEmail(
  emailQueue: EmailQueueService,
  appUrl: string,
  email: string,
  buildingName: string,
): Promise<void> {
  const html = await renderSimpleNotification({
    title: 'Nuovo condominio collegato',
    body:
      `Sei stato aggiunto al condominio ${buildingName}. ` +
      'Puoi accedere subito con il tuo account CivicoZero esistente, non serve creare una nuova password.',
    actionUrl: `${appUrl}/login`,
    actionLabel: 'Accedi',
  });
  await emailQueue.enqueue({
    to: email,
    subject: `Sei stato aggiunto al condominio ${buildingName}`,
    html,
    templateSlug: 'condomino_building_linked',
  });
}
