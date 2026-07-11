import { applyDecorators, SetMetadata, UseGuards } from '@nestjs/common';
import { AiOperationType } from '@prisma/client';
import { AiQuotaGuard, AI_OPERATION_KEY } from './ai-quota.guard';

export const AiOperation = (operation: AiOperationType): MethodDecorator =>
  applyDecorators(SetMetadata(AI_OPERATION_KEY, operation), UseGuards(AiQuotaGuard));
