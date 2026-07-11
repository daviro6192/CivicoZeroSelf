jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  NotificationResponseDto: class {},
  NotificationPreferencesDto: class {},
  ListNotificationsQueryDto: class {},
  PaginatedResponseDto: class {},
}));

import { NotificationsController } from '../notifications.controller';

const MOCK_NOTIF = { id: 'n1', title: 'Nuova rata', type: 'rate', read: false };
const MOCK_LIST = {
  data: [MOCK_NOTIF],
  meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNext: false, hasPrev: false },
};
const MOCK_PREFS = [{ notificationType: 'rate', channelApp: true, channelEmail: true, channelSms: false }];

function createMocks() {
  return {
    notificationsService: {
      list: jest.fn(() => Promise.resolve(MOCK_LIST)),
      markRead: jest.fn(() => Promise.resolve({ ...MOCK_NOTIF, read: true })),
      markAllRead: jest.fn(() => Promise.resolve()),
      getUnreadCount: jest.fn(() => Promise.resolve({ count: 5 })),
      getPreferences: jest.fn(() => Promise.resolve(MOCK_PREFS)),
      updatePreferences: jest.fn(() => Promise.resolve(MOCK_PREFS)),
      unsubscribeEmail: jest.fn(() => Promise.resolve()),
    },
    unsubscribeTokens: {
      generate: jest.fn(() => 'token'),
      verify: jest.fn(() => ({ userId: 'u1', notificationType: 'ticket' })),
    },
  };
}

function mockRes() {
  const res: { statusCode?: number; bodySent?: string; type?: string } = {};
  return {
    status: jest.fn(function (this: never, code: number) {
      res.statusCode = code;
      return this;
    }),
    type: jest.fn(function (this: never, t: string) {
      res.type = t;
      return this;
    }),
    send: jest.fn(function (this: never, body: string) {
      res.bodySent = body;
      return this;
    }),
    captured: res,
  } as never;
}

function mockReq() {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'condomino', studioId: null, sessionId: 's1' },
  } as any;
}

describe('NotificationsController', () => {
  let controller: NotificationsController;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    controller = new NotificationsController(mocks.notificationsService as any, mocks.unsubscribeTokens as any);
  });

  it('list delegates to service with user id', async () => {
    const result = await controller.list(mockReq(), {} as any);
    expect(result).toEqual(MOCK_LIST);
    expect(mocks.notificationsService.list).toHaveBeenCalledWith('u1', {});
  });

  it('markRead delegates to service', async () => {
    const result = await controller.markRead(mockReq(), 'n1');
    expect(result).toEqual({ ...MOCK_NOTIF, read: true });
    expect(mocks.notificationsService.markRead).toHaveBeenCalledWith('u1', 'n1');
  });

  it('markAllRead delegates to service', async () => {
    await controller.markAllRead(mockReq());
    expect(mocks.notificationsService.markAllRead).toHaveBeenCalledWith('u1');
  });

  it('getUnreadCount delegates to service', async () => {
    const result = await controller.getUnreadCount(mockReq());
    expect(result).toEqual({ count: 5 });
    expect(mocks.notificationsService.getUnreadCount).toHaveBeenCalledWith('u1');
  });

  it('getPreferences delegates to service', async () => {
    const result = await controller.getPreferences(mockReq());
    expect(result).toEqual(MOCK_PREFS);
    expect(mocks.notificationsService.getPreferences).toHaveBeenCalledWith('u1');
  });

  it('updatePreferences delegates to service', async () => {
    const prefs = [{ notificationType: 'rate', channelApp: false, channelEmail: true, channelSms: false }];
    const result = await controller.updatePreferences(mockReq(), prefs as any);
    expect(result).toEqual(MOCK_PREFS);
    expect(mocks.notificationsService.updatePreferences).toHaveBeenCalledWith('u1', prefs);
  });

  it('unsubscribePost applies unsubscribe for valid token', async () => {
    const result = await controller.unsubscribePost('token');
    expect(result).toEqual({ message: 'Unsubscribed' });
    expect(mocks.unsubscribeTokens.verify).toHaveBeenCalledWith('token');
    expect(mocks.notificationsService.unsubscribeEmail).toHaveBeenCalledWith('u1', 'ticket');
  });

  it('unsubscribePost throws BadRequest for invalid token', async () => {
    mocks.unsubscribeTokens.verify.mockReturnValueOnce(null as any);
    await expect(controller.unsubscribePost('bad')).rejects.toThrow('INVALID_UNSUBSCRIBE_TOKEN');
    expect(mocks.notificationsService.unsubscribeEmail).not.toHaveBeenCalled();
  });

  it('unsubscribeGet returns html confirmation for valid token', async () => {
    const res = mockRes();
    await controller.unsubscribeGet('token', res as any);
    expect((res as any).status).toHaveBeenCalledWith(200);
    expect((res as any).type).toHaveBeenCalledWith('text/html');
    expect(mocks.notificationsService.unsubscribeEmail).toHaveBeenCalledWith('u1', 'ticket');
  });

  it('unsubscribeGet returns 400 html for invalid token', async () => {
    mocks.unsubscribeTokens.verify.mockReturnValueOnce(null as any);
    const res = mockRes();
    await controller.unsubscribeGet('bad', res as any);
    expect((res as any).status).toHaveBeenCalledWith(400);
    expect(mocks.notificationsService.unsubscribeEmail).not.toHaveBeenCalled();
  });
});
