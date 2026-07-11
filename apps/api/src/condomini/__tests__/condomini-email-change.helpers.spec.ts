jest.mock('../../email/templates/render', () => ({
  renderSimpleNotification: jest.fn(() => Promise.resolve('<p>html</p>')),
}));

import { resolveEmailChange, sendEmailChangedNotifications } from '../condomini-email-change.helpers';

describe('condomini-email-change.helpers', () => {
  describe('resolveEmailChange', () => {
    it('returns null when next email is undefined', async () => {
      const prisma = { client: { user: { findUnique: jest.fn() } } };
      const result = await resolveEmailChange(prisma as never, undefined, 'old@x.it', 'u1');
      expect(result).toBeNull();
      expect(prisma.client.user.findUnique).not.toHaveBeenCalled();
    });

    it('returns null when next email equals current', async () => {
      const prisma = { client: { user: { findUnique: jest.fn() } } };
      const result = await resolveEmailChange(prisma as never, 'same@x.it', 'same@x.it', 'u1');
      expect(result).toBeNull();
    });

    it('returns change object when email is free', async () => {
      const prisma = {
        client: {
          user: {
            findUnique: jest.fn().mockResolvedValueOnce(null).mockResolvedValueOnce({ studioId: 's1' }),
          },
        },
      };
      const result = await resolveEmailChange(prisma as never, 'new@x.it', 'old@x.it', 'u1');
      expect(result).toEqual({ oldEmail: 'old@x.it', newEmail: 'new@x.it', studioId: 's1' });
    });

    it('returns change when same email belongs to same user', async () => {
      const prisma = {
        client: {
          user: {
            findUnique: jest.fn().mockResolvedValueOnce({ id: 'u1' }).mockResolvedValueOnce({ studioId: 's1' }),
          },
        },
      };
      const result = await resolveEmailChange(prisma as never, 'new@x.it', 'old@x.it', 'u1');
      expect(result).toEqual({ oldEmail: 'old@x.it', newEmail: 'new@x.it', studioId: 's1' });
    });

    it('throws ConflictException when email belongs to another user', async () => {
      const prisma = { client: { user: { findUnique: jest.fn().mockResolvedValue({ id: 'u2' }) } } };
      await expect(resolveEmailChange(prisma as never, 'new@x.it', 'old@x.it', 'u1')).rejects.toThrow();
    });
  });

  describe('sendEmailChangedNotifications', () => {
    it('enqueues two emails (old and new address)', async () => {
      const enqueue = jest.fn().mockResolvedValue('id');
      const queue = { enqueue } as never;
      const prisma = { client: { studio: { findUnique: jest.fn().mockResolvedValue(null) } } };
      await sendEmailChangedNotifications(prisma as never, queue, {
        oldEmail: 'old@x.it',
        newEmail: 'new@x.it',
        studioId: 's1',
      });
      expect(enqueue).toHaveBeenCalledTimes(2);
      const calls = enqueue.mock.calls.map((c) => c[0].to);
      expect(calls).toEqual(['old@x.it', 'new@x.it']);
    });
  });
});
