import { sendTokenResponse, REFRESH_COOKIE_PATH } from '../cookie.utils';

function mockRes() {
  const res: Record<string, jest.Mock> = {
    cookie: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
  };
  return res;
}

describe('cookie.utils', () => {
  it('sets refresh token cookie and returns access token in body', () => {
    const res = mockRes();
    sendTokenResponse(res as any, { accessToken: 'at', refreshToken: 'rt' } as any);
    expect(res.cookie).toHaveBeenCalledWith(
      'refreshToken',
      'rt',
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'strict',
        path: REFRESH_COOKIE_PATH,
      }),
    );
    expect(res.json).toHaveBeenCalledWith({ accessToken: 'at' });
  });

  it('sets hasSession indicator cookie with lax sameSite for cross-site redirects', () => {
    const res = mockRes();
    sendTokenResponse(res as any, { accessToken: 'at', refreshToken: 'rt' } as any);
    expect(res.cookie).toHaveBeenCalledWith('hasSession', '1', expect.objectContaining({ path: '/', sameSite: 'lax' }));
  });

  it('includes requires2FA when present', () => {
    const res = mockRes();
    sendTokenResponse(res as any, { accessToken: 'at', refreshToken: 'rt', requires2FA: true } as any);
    expect(res.json).toHaveBeenCalledWith({ accessToken: 'at', requires2FA: true });
  });

  it('includes requiresSessionConfirm and activeSessions when present', () => {
    const res = mockRes();
    const sessions = [{ id: 's1' }];
    sendTokenResponse(
      res as any,
      {
        accessToken: 'at',
        refreshToken: 'rt',
        requiresSessionConfirm: true,
        activeSessions: sessions,
      } as any,
    );
    expect(res.json).toHaveBeenCalledWith({
      accessToken: 'at',
      requiresSessionConfirm: true,
      activeSessions: sessions,
    });
  });

  it('does not include refreshToken in response body', () => {
    const res = mockRes();
    sendTokenResponse(res as any, { accessToken: 'at', refreshToken: 'rt' } as any);
    const body = (res.json as jest.Mock).mock.calls[0][0];
    expect(body).not.toHaveProperty('refreshToken');
  });
});
