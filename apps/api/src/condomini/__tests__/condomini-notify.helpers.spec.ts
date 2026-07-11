jest.mock('../../email/templates/render', () => ({
  renderCondominoInvite: jest.fn(() => Promise.resolve('<html>invite</html>')),
  renderSimpleNotification: jest.fn(() => Promise.resolve('<html>linked</html>')),
}));

import { renderCondominoInvite, renderSimpleNotification } from '../../email/templates/render';
import { sendCondominoInviteEmail, sendBuildingLinkedEmail } from '../condomini-notify.helpers';

describe('condomini-notify.helpers', () => {
  let emailQueue: { enqueue: jest.Mock };

  beforeEach(() => {
    emailQueue = { enqueue: jest.fn(() => Promise.resolve('job-1')) };
    jest.clearAllMocks();
  });

  describe('sendCondominoInviteEmail', () => {
    it('enqueues the invite with the activation link', async () => {
      await sendCondominoInviteEmail(emailQueue as any, 'http://app', {
        email: 'a@b.it',
        token: 'tok',
        buildingName: 'Aurora',
      });
      expect(renderCondominoInvite).toHaveBeenCalledWith({
        activationUrl: 'http://app/activate?token=tok',
        qrCodeDataUrl: undefined,
      });
      expect(emailQueue.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'a@b.it',
          subject: 'Invito CivicoZero - Aurora',
          templateSlug: 'condomino_invite',
        }),
      );
    });
  });

  describe('sendBuildingLinkedEmail', () => {
    it('enqueues an informational notification for active accounts', async () => {
      await sendBuildingLinkedEmail(emailQueue as any, 'http://app', 'a@b.it', 'Aurora');
      expect(renderSimpleNotification).toHaveBeenCalledWith(
        expect.objectContaining({ title: 'Nuovo condominio collegato', actionUrl: 'http://app/login' }),
      );
      expect(emailQueue.enqueue).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'a@b.it',
          subject: 'Sei stato aggiunto al condominio Aurora',
          templateSlug: 'condomino_building_linked',
        }),
      );
    });
  });
});
