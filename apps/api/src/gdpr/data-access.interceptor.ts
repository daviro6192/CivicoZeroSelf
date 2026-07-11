import { Injectable, CallHandler, ExecutionContext, NestInterceptor } from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request } from 'express';
import { AuthenticatedUser } from '../auth/types';
import { GdprService } from './gdpr.service';

const ADMIN_ROLES = ['superuser', 'admin', 'staff'];

@Injectable()
export class DataAccessInterceptor implements NestInterceptor {
  constructor(private readonly gdprService: GdprService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const user = req.user as AuthenticatedUser | undefined;

    if (!user || !ADMIN_ROLES.includes(user.role)) {
      return next.handle();
    }

    const action = this.resolveAction(req.method);
    const resource = req.originalUrl;
    const ip = req.ip || null;

    return next.handle().pipe(
      tap(() => {
        void this.gdprService.logAccess({ userId: user.id, action, resource, ip });
      }),
    );
  }

  private resolveAction(method: string): string {
    if (method === 'GET') {
      return 'read';
    }
    if (method === 'DELETE') {
      return 'delete';
    }
    return 'write';
  }
}
