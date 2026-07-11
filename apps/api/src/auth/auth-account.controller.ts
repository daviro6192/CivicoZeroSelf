import { Controller, Req, Param } from '@nestjs/common';
import { Request } from 'express';
import { ControllerDefine, SessionDto, MyBuildingDto } from '@civicozero/shared';
import { SessionService } from './session.service';
import { AuthProfileService } from './auth-profile.service';
import { AuthenticatedUser } from './types';

@Controller('auth')
export class AuthAccountController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly profileService: AuthProfileService,
  ) {}

  @ControllerDefine({ method: 'GET', path: 'me/sessions', summary: 'list active sessions', response: SessionDto })
  async getSessions(@Req() req: Request): Promise<SessionDto[]> {
    const user = req.user as AuthenticatedUser;
    const sessions = await this.sessionService.getUserSessions(user.id, user.sessionId);
    return sessions as unknown as SessionDto[];
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'me/sessions/:sessionId',
    summary: 'revoke a specific session',
    params: { sessionId: { type: 'uuid', description: 'session to revoke' } },
  })
  async revokeSession(@Req() req: Request, @Param('sessionId') sessionId: string): Promise<{ message: string }> {
    const user = req.user as AuthenticatedUser;
    const sessions = await this.sessionService.getUserSessions(user.id, user.sessionId);
    const owns = sessions.some((s) => s.id === sessionId);
    if (!owns) {
      return { message: 'Session not found' };
    }
    await this.sessionService.destroySession(sessionId);
    return { message: 'Session revoked' };
  }

  @ControllerDefine({
    method: 'DELETE',
    path: 'me/sessions',
    summary: 'revoke all sessions except the current one',
  })
  async revokeOtherSessions(@Req() req: Request): Promise<{ message: string; revoked: number }> {
    const user = req.user as AuthenticatedUser;
    const sessions = await this.sessionService.getUserSessions(user.id, user.sessionId);
    const others = sessions.filter((s) => !s.current);
    await this.sessionService.destroyAllSessions(user.id, user.sessionId);
    return { message: 'Other sessions revoked', revoked: others.length };
  }

  @ControllerDefine({ method: 'GET', path: 'me/properties', summary: 'get condomino properties', roles: ['condomino'] })
  async getProperties(@Req() req: Request): Promise<Record<string, unknown>[]> {
    const user = req.user as AuthenticatedUser;
    return this.profileService.getUserProperties(user.id);
  }

  @ControllerDefine({
    method: 'GET',
    path: 'me/buildings',
    summary: 'list buildings the condomino belongs to',
    roles: ['condomino'],
    responseItem: MyBuildingDto,
  })
  async getBuildings(@Req() req: Request): Promise<MyBuildingDto[]> {
    const user = req.user as AuthenticatedUser;
    return this.profileService.getUserBuildings(user.id);
  }

  @ControllerDefine({ method: 'GET', path: 'me/studios', summary: 'get user studios', roles: ['admin', 'staff'] })
  async getStudios(@Req() req: Request): Promise<Record<string, unknown>[]> {
    const user = req.user as AuthenticatedUser;
    return this.profileService.getUserStudios(user.id);
  }
}
