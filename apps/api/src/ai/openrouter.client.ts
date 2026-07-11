import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type ChatContentPart = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string | ChatContentPart[];
}

export interface OpenRouterPromptInput {
  model?: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
}

export interface OpenRouterPromptResult {
  content: string;
  tokensIn: number;
  tokensOut: number;
  modelUsed: string;
}

interface ChatCompletionResponse {
  model?: string;
  choices?: Array<{
    message?: { role?: string; content?: string };
    finish_reason?: string;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
const DEFAULT_MODEL = 'anthropic/claude-haiku-4.5';
const REQUEST_TIMEOUT_MS = 60_000;

function nonEmpty(value: string | undefined | null): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function toUserMessage(status: number): string {
  if (status === 400) {
    return 'Errore di configurazione del servizio AI. Contatta il supporto.';
  }
  if (status === 401 || status === 403) {
    return 'Servizio AI non autorizzato. Contatta il supporto.';
  }
  if (status === 429) {
    return 'Servizio AI temporaneamente saturo. Riprova fra qualche minuto.';
  }
  if (status >= 500) {
    return 'Il servizio AI non e raggiungibile. Riprova piu tardi.';
  }
  return 'Elaborazione AI fallita. Riprova piu tardi.';
}

@Injectable()
export class OpenRouterClient {
  private readonly logger = new Logger(OpenRouterClient.name);
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly defaultModel: string;
  private readonly referer: string;

  constructor(config: ConfigService) {
    this.apiKey = config.get<string>('OPENROUTER_API_KEY') ?? '';
    this.baseUrl = nonEmpty(config.get<string>('OPENROUTER_BASE_URL')) ?? DEFAULT_BASE_URL;
    this.defaultModel = nonEmpty(config.get<string>('OPENROUTER_DEFAULT_MODEL')) ?? DEFAULT_MODEL;
    this.referer = nonEmpty(config.get<string>('APP_URL')) ?? 'https://civicozero.app';
  }

  async runPrompt(input: OpenRouterPromptInput): Promise<OpenRouterPromptResult> {
    if (!this.apiKey) {
      throw new Error('OPENROUTER_API_KEY is not configured');
    }

    const model = nonEmpty(input.model) ?? this.defaultModel;
    if (!model) {
      throw new Error('No AI model configured (OPENROUTER_DEFAULT_MODEL empty and no input.model)');
    }
    const response = await fetch(`${this.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': this.referer,
        'X-Title': 'CivicoZero',
      },
      body: JSON.stringify({
        model,
        messages: input.messages,
        max_tokens: input.maxTokens,
        temperature: input.temperature,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      await this.throwHttpError(response);
    }

    const data = (await response.json()) as ChatCompletionResponse;
    return this.parseResult(data, model);
  }

  private async throwHttpError(response: Response): Promise<never> {
    const errorBody = await response.text().catch(() => '');
    const truncated = errorBody.slice(0, 500);
    this.logger.error(`OpenRouter request failed: ${String(response.status)} ${truncated}`);
    throw new Error(toUserMessage(response.status));
  }

  private parseResult(data: ChatCompletionResponse, fallbackModel: string): OpenRouterPromptResult {
    const choice = data.choices?.[0];
    if (!choice?.message?.content) {
      throw new Error('OpenRouter response had no choices');
    }
    return {
      content: choice.message.content,
      tokensIn: data.usage?.prompt_tokens ?? 0,
      tokensOut: data.usage?.completion_tokens ?? 0,
      modelUsed: data.model ?? fallbackModel,
    };
  }
}
