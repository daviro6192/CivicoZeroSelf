import { Response } from 'express';
import { AuthTokensDto } from '@civicozero/shared';

export const REFRESH_COOKIE_PATH = '/api/v1/auth/refresh';

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: REFRESH_COOKIE_PATH,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export function sendTokenResponse(res: Response, tokens: AuthTokensDto): void {
  if (tokens.refreshToken) {
    res.cookie('refreshToken', tokens.refreshToken, REFRESH_COOKIE_OPTIONS);
    res.cookie('hasSession', '1', {
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
  }
  const body: Record<string, unknown> = { accessToken: tokens.accessToken };
  if (tokens.requires2FA) {
    body.requires2FA = true;
  }
  if (tokens.requiresSessionConfirm) {
    body.requiresSessionConfirm = true;
  }
  if (tokens.activeSessions) {
    body.activeSessions = tokens.activeSessions;
  }
  if (tokens.requiresRoleChoice) {
    body.requiresRoleChoice = true;
  }
  if (tokens.roleChoices) {
    body.roleChoices = tokens.roleChoices;
  }
  res.json(body);
}
