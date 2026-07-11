import { Body, Controller, Param, Req } from '@nestjs/common';
import type { Request } from 'express';
import {
  ControllerDefine,
  AdminAiConfigDto,
  UpdateAdminAiConfigDto,
  TestAdminAiConfigDto,
  TestAdminAiConfigResponseDto,
  AI_OPERATION_TYPES,
  type AiOperationType,
} from '@civicozero/shared';
import type { AuthenticatedUser } from '../auth/types';
import { AiConfigService, type AiConfigDetail } from '../ai/ai-config.service';
import { OpenRouterClient } from '../ai/openrouter.client';
import { AiPricingService } from '../ai/ai-pricing.service';

function toDto(detail: AiConfigDetail): AdminAiConfigDto {
  const dto = new AdminAiConfigDto();
  dto.operationType = detail.operationType;
  dto.systemPrompt = detail.systemPrompt;
  dto.userPromptInstruction = detail.userPromptInstruction;
  dto.model = detail.model;
  dto.updatedById = detail.updatedById;
  dto.updatedAt = detail.updatedAt;
  dto.isDefault = detail.isDefault;
  return dto;
}

function getUser(req: Request): AuthenticatedUser {
  return req.user as AuthenticatedUser;
}

function assertValidOperation(operationType: string): asserts operationType is AiOperationType {
  if (!(AI_OPERATION_TYPES as readonly string[]).includes(operationType)) {
    throw new Error(`Invalid operation type: ${operationType}`);
  }
}

@Controller('admin/ai-configs')
export class AdminAiConfigController {
  constructor(
    private readonly aiConfig: AiConfigService,
    private readonly openRouter: OpenRouterClient,
    private readonly pricing: AiPricingService,
  ) {}

  @ControllerDefine({
    method: 'GET',
    path: '',
    summary: 'list all AI configurations (super-admin)',
    roles: ['superuser'],
    response: AdminAiConfigDto,
  })
  async list(): Promise<AdminAiConfigDto[]> {
    const details = await this.aiConfig.listAll();
    return details.map(toDto);
  }

  @ControllerDefine({
    method: 'GET',
    path: ':operationType',
    summary: 'get single AI configuration (super-admin)',
    roles: ['superuser'],
    params: { operationType: { type: 'string', description: 'AI operation type' } },
    response: AdminAiConfigDto,
  })
  async getOne(@Param('operationType') operationType: string): Promise<AdminAiConfigDto> {
    assertValidOperation(operationType);
    const detail = await this.aiConfig.getDetail(operationType);
    return toDto(detail);
  }

  @ControllerDefine({
    method: 'PATCH',
    path: ':operationType',
    summary: 'update AI configuration (super-admin)',
    roles: ['superuser'],
    params: { operationType: { type: 'string', description: 'AI operation type' } },
    request: UpdateAdminAiConfigDto,
    response: AdminAiConfigDto,
    errors: [400],
  })
  async update(
    @Param('operationType') operationType: string,
    @Body() dto: UpdateAdminAiConfigDto,
    @Req() req: Request,
  ): Promise<AdminAiConfigDto> {
    assertValidOperation(operationType);
    const user = getUser(req);
    const detail = await this.aiConfig.upsert(
      operationType,
      {
        systemPrompt: dto.systemPrompt,
        userPromptInstruction: dto.userPromptInstruction,
        model: dto.model,
      },
      user.id,
    );
    return toDto(detail);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':operationType/reset',
    summary: 'reset AI configuration to code defaults (super-admin)',
    roles: ['superuser'],
    params: { operationType: { type: 'string', description: 'AI operation type' } },
    response: AdminAiConfigDto,
  })
  async reset(@Param('operationType') operationType: string): Promise<AdminAiConfigDto> {
    assertValidOperation(operationType);
    const detail = await this.aiConfig.reset(operationType);
    return toDto(detail);
  }

  @ControllerDefine({
    method: 'POST',
    path: ':operationType/test',
    summary: 'run AI sandbox test with given prompts (super-admin)',
    roles: ['superuser'],
    params: { operationType: { type: 'string', description: 'AI operation type' } },
    request: TestAdminAiConfigDto,
    response: TestAdminAiConfigResponseDto,
    errors: [400],
  })
  async test(
    @Param('operationType') operationType: string,
    @Body() dto: TestAdminAiConfigDto,
  ): Promise<TestAdminAiConfigResponseDto> {
    assertValidOperation(operationType);
    const userContent =
      dto.samplePayload && dto.samplePayload.trim().length > 0
        ? `${dto.samplePayload}\n\n${dto.userPromptInstruction}`
        : dto.userPromptInstruction;
    const result = await this.openRouter.runPrompt({
      messages: [
        { role: 'system', content: dto.systemPrompt },
        { role: 'user', content: userContent },
      ],
      model: dto.model && dto.model.trim().length > 0 ? dto.model : undefined,
    });
    const costUsd = await this.pricing.getCostUsd(result.modelUsed, result.tokensIn, result.tokensOut);
    const response = new TestAdminAiConfigResponseDto();
    response.content = result.content;
    response.modelUsed = result.modelUsed;
    response.tokensIn = result.tokensIn;
    response.tokensOut = result.tokensOut;
    response.costUsd = costUsd;
    return response;
  }
}
