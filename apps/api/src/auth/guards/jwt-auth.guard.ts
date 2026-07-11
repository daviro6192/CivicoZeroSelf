import { Injectable, ExecutionContext, UnauthorizedException, Inject } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../../redis/redis.module';
import { AuthenticatedUser } from '../types';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly reflector: Reflector,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [context.getHandler(), context.getClass()]);
    if (isPublic) {
      return true;
    }
    const result = await (super.canActivate(context) as Promise<boolean>);
    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as AuthenticatedUser;
    await this.checkBlacklist(user.sessionId);
    return result;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/explicit-module-boundary-types
  handleRequest(err: any, user: any): any {
    if (err || !user) {
      throw new UnauthorizedException('Invalid or expired token');
    }
    return user;
  }

  private async checkBlacklist(sessionId: string): Promise<void> {
    const isBlacklisted = await this.redis.get(`session:blacklist:${sessionId}`);
    if (isBlacklisted) {
      throw new UnauthorizedException('Session has been revoked');
    }
  }
}
