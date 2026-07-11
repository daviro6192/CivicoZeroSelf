jest.mock('@civicozero/shared', () => ({
  ControllerDefine: () => () => {},
  SessionDto: class {},
  MyBuildingDto: class {},
}));

import { AuthAccountController } from '../auth-account.controller';

function mockReq(overrides: Record<string, unknown> = {}) {
  return {
    user: { id: 'u1', email: 'a@b.com', role: 'admin', studioId: 'st1', sessionId: 's1' },
    headers: { 'user-agent': 'jest' },
    ip: '10.0.0.1',
    ...overrides,
  } as any;
}

describe('AuthAccountController', () => {
  let controller: AuthAccountController;
  let sessionService: Record<string, jest.Mock>;
  let profileService: Record<string, jest.Mock>;

  beforeEach(() => {
    sessionService = {
      getUserSessions: jest.fn(() =>
        Promise.resolve([
          { id: 's1', ip: '1.2.3.4', userAgent: 'ua', createdAt: new Date(), lastActive: new Date(), current: true },
          { id: 's2', ip: '2.2.2.2', userAgent: 'ua2', createdAt: new Date(), lastActive: new Date(), current: false },
          { id: 's3', ip: '3.3.3.3', userAgent: 'ua3', createdAt: new Date(), lastActive: new Date(), current: false },
        ]),
      ),
      destroySession: jest.fn(() => Promise.resolve()),
      destroyAllSessions: jest.fn(() => Promise.resolve()),
    };
    profileService = {
      getUserProperties: jest.fn(() => Promise.resolve([])),
      getUserStudios: jest.fn(() => Promise.resolve([])),
      getUserBuildings: jest.fn(() => Promise.resolve([])),
    };
    controller = new AuthAccountController(sessionService as any, profileService as any);
  });

  it('revokes only owned sessions', async () => {
    const result = await controller.revokeSession(mockReq(), 'unknown-session');
    expect(result).toEqual({ message: 'Session not found' });
    expect(sessionService.destroySession).not.toHaveBeenCalled();
  });

  it('revokes owned session', async () => {
    const result = await controller.revokeSession(mockReq(), 's1');
    expect(result).toEqual({ message: 'Session revoked' });
    expect(sessionService.destroySession).toHaveBeenCalledWith('s1');
  });

  it('revokes all other sessions and returns count', async () => {
    const result = await controller.revokeOtherSessions(mockReq());
    expect(result).toEqual({ message: 'Other sessions revoked', revoked: 2 });
    expect(sessionService.destroyAllSessions).toHaveBeenCalledWith('u1', 's1');
  });

  it('delegates getProperties to profileService', async () => {
    await controller.getProperties(mockReq());
    expect(profileService.getUserProperties).toHaveBeenCalledWith('u1');
  });

  it('delegates getStudios to profileService', async () => {
    await controller.getStudios(mockReq());
    expect(profileService.getUserStudios).toHaveBeenCalledWith('u1');
  });

  it('delegates getBuildings to profileService', async () => {
    await controller.getBuildings(mockReq());
    expect(profileService.getUserBuildings).toHaveBeenCalledWith('u1');
  });
});
