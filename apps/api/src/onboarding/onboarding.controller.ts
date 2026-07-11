import { Controller, Req } from '@nestjs/common';
import { Request } from 'express';
import { ControllerDefine, OnboardingStateDto } from '@civicozero/shared';
import { OnboardingService } from './onboarding.service';
import { AuthenticatedUser } from '../auth/types';

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

function requireStudioId(req: Request): string {
  const user = getUser(req);
  if (!user.studioId) {
    throw new Error('No studio associated');
  }
  return user.studioId;
}

@Controller('onboarding')
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @ControllerDefine({
    method: 'GET',
    path: 'state',
    summary: 'get onboarding state',
    roles: ['admin', 'staff'],
    response: OnboardingStateDto,
  })
  async getState(@Req() req: Request): Promise<Record<string, unknown>> {
    const user = getUser(req);
    const studioId = requireStudioId(req);
    return (await this.onboardingService.getState(user.id, studioId)) as unknown as Record<string, unknown>;
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'tour-completed',
    summary: 'mark guided tour as completed',
    roles: ['admin', 'staff'],
  })
  async completeTour(@Req() req: Request): Promise<void> {
    const user = getUser(req);
    await this.onboardingService.completeTour(user.id);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: 'checklist-dismissed',
    summary: 'dismiss onboarding checklist',
    roles: ['admin', 'staff'],
  })
  async dismissChecklist(@Req() req: Request): Promise<void> {
    const user = getUser(req);
    await this.onboardingService.dismissChecklist(user.id);
  }
}
