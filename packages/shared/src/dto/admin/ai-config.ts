import { FieldDefine } from '../../decorators';
import { AI_OPERATION_TYPES, AiOperationType } from '../../types/enums';

export class AdminAiConfigDto {
  @FieldDefine({ description: 'operation type', values: AI_OPERATION_TYPES })
  operationType: AiOperationType;

  @FieldDefine({ description: 'system prompt sent to AI', example: 'Sei un esperto...' })
  systemPrompt: string;

  @FieldDefine({ description: 'user prompt instruction appended to dynamic payload', example: 'Ritorna il JSON.' })
  userPromptInstruction: string;

  @FieldDefine({ description: 'openrouter model id; empty = use env default', example: 'anthropic/claude-haiku-4.5' })
  model: string;

  @FieldDefine({ description: 'user id of last editor', format: 'uuid', required: false })
  updatedById?: string | null;

  @FieldDefine({ description: 'last update timestamp', type: 'date', required: false })
  updatedAt?: string | null;

  @FieldDefine({ description: 'true when no DB override exists (using code defaults)', type: 'boolean' })
  isDefault: boolean;
}

export class UpdateAdminAiConfigDto {
  @FieldDefine({ description: 'system prompt', minLength: 1, maxLength: 8000 })
  systemPrompt: string;

  @FieldDefine({ description: 'user prompt instruction', minLength: 1, maxLength: 8000 })
  userPromptInstruction: string;

  @FieldDefine({ description: 'openrouter model id; empty string = use env default', maxLength: 200 })
  model: string;
}

export class TestAdminAiConfigDto {
  @FieldDefine({ description: 'system prompt to test', minLength: 1, maxLength: 8000 })
  systemPrompt: string;

  @FieldDefine({ description: 'user prompt to test', minLength: 1, maxLength: 8000 })
  userPromptInstruction: string;

  @FieldDefine({ description: 'optional model override', maxLength: 200, required: false })
  model?: string;

  @FieldDefine({ description: 'sample payload content sent in user message', maxLength: 4000, required: false })
  samplePayload?: string;
}

export class TestAdminAiConfigResponseDto {
  @FieldDefine({ description: 'raw AI response content' })
  content: string;

  @FieldDefine({ description: 'model actually used', example: 'anthropic/claude-haiku-4.5' })
  modelUsed: string;

  @FieldDefine({ description: 'input tokens', type: 'number' })
  tokensIn: number;

  @FieldDefine({ description: 'output tokens', type: 'number' })
  tokensOut: number;

  @FieldDefine({ description: 'estimated cost usd', type: 'number' })
  costUsd: number;
}
