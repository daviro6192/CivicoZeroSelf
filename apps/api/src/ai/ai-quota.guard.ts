import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { AiOperationType } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/types';
import { AiQuotaService } from './ai-quota.service';

export const AI_OPERATION_KEY = 'ai_operation';

function nextMonthStartIso(now: Date = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0)).toISOString();
}

@Injectable()
export class AiQuotaGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly aiQuota: AiQuotaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const operation = this.reflector.get<AiOperationType | undefined>(AI_OPERATION_KEY, ctx.getHandler());
    if (!operation) {
      return true;
    }
    const req = ctx.switchToHttp().getRequest<Request>();
    const res = ctx.switchToHttp().getResponse<Response>();
    const user = req.user as AuthenticatedUser | undefined;
    if (!user?.studioId) {
      throw new ForbiddenException({ code: 'NO_STUDIO', message: 'Studio non associato' });
    }

    const limit = await this.aiQuota.resolveLimit(user.studioId, operation);
    const snap = await this.aiQuota.getUsage(user.studioId, operation);
    const reset = nextMonthStartIso();

    res.setHeader('X-AI-Quota-Limit', String(limit));
    res.setHeader('X-AI-Quota-Remaining', String(snap.remaining));
    res.setHeader('X-AI-Quota-Reset', reset);

    if (limit <= 0) {
      throw new ForbiddenException({
        code: 'AI_MODULE_NOT_ACTIVE',
        message: 'Modulo AI non incluso nel piano corrente',
      });
    }
    if (snap.used >= limit) {
      throw new HttpException(
        { code: 'AI_QUOTA_EXCEEDED', message: 'Quota AI mensile esaurita', reset },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
