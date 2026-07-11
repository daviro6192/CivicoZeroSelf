import { Injectable, CanActivate, ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { AuthenticatedUser } from '../types';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>('isPublic', [context.getHandler(), context.getClass()]);
    if (isPublic) {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<string[] | undefined>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      const allAuthenticated = this.reflector.getAllAndOverride<boolean | undefined>('allAuthenticated', [
        context.getHandler(),
        context.getClass(),
      ]);
      if (allAuthenticated !== true) {
        throw new ForbiddenException('Accesso non autorizzato');
      }
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const user = request.user as AuthenticatedUser | undefined;
    if (!user) {
      throw new UnauthorizedException('Autenticazione richiesta');
    }

    if (!requiredRoles.includes(user.role)) {
      throw new ForbiddenException('Permessi insufficienti per questa operazione');
    }
    return true;
  }
}
