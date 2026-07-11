import { OpenRouterClient } from '../openrouter.client';

function buildClient(envOverrides: Record<string, string | undefined> = {}): OpenRouterClient {
  const env: Record<string, string> = {
    OPENROUTER_API_KEY: 'test-key',
    OPENROUTER_BASE_URL: 'https://router.test/api/v1',
    OPENROUTER_DEFAULT_MODEL: 'anthropic/claude-haiku-4.5',
    APP_URL: 'https://app.test',
    ...(envOverrides as Record<string, string>),
  };
  const config = { get: jest.fn((k: string) => env[k]) } as any;
  return new OpenRouterClient(config);
}

function mockFetchOnce(payload: unknown, init: { ok?: boolean; status?: number } = {}): jest.Mock {
  const mock = jest.fn(() =>
    Promise.resolve({
      ok: init.ok ?? true,
      status: init.status ?? 200,
      json: () => Promise.resolve(payload),
      text: () => Promise.resolve(typeof payload === 'string' ? payload : JSON.stringify(payload)),
    } as unknown as Response),
  );
  global.fetch = mock as unknown as typeof fetch;
  return mock;
}

describe('OpenRouterClient', () => {
  afterEach(() => {
    delete (global as { fetch?: typeof fetch }).fetch;
  });

  it('throws when api key is missing', async () => {
    const client = buildClient({ OPENROUTER_API_KEY: '' });
    await expect(client.runPrompt({ messages: [{ role: 'user', content: 'hi' }] })).rejects.toThrow(
      /OPENROUTER_API_KEY/,
    );
  });

  it('posts to chat/completions with auth and required headers', async () => {
    const fetchMock = mockFetchOnce({
      model: 'anthropic/claude-haiku-4.5',
      choices: [{ message: { role: 'assistant', content: 'ok' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
    });
    const client = buildClient();
    const result = await client.runPrompt({ messages: [{ role: 'user', content: 'ping' }], maxTokens: 100 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://router.test/api/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer test-key');
    expect((init.headers as Record<string, string>)['HTTP-Referer']).toBe('https://app.test');
    expect((init.headers as Record<string, string>)['X-Title']).toBe('CivicoZero');

    expect(result).toEqual({
      content: 'ok',
      tokensIn: 10,
      tokensOut: 5,
      modelUsed: 'anthropic/claude-haiku-4.5',
    });
  });

  it('uses provided model over default', async () => {
    const fetchMock = mockFetchOnce({
      model: 'openai/gpt-4o',
      choices: [{ message: { role: 'assistant', content: 'r' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
    });
    const client = buildClient();
    await client.runPrompt({ model: 'openai/gpt-4o', messages: [{ role: 'user', content: 'x' }] });
    const body = JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string) as {
      model: string;
    };
    expect(body.model).toBe('openai/gpt-4o');
  });

  it('throws user-friendly italian message on 429', async () => {
    mockFetchOnce('boom: rate limited' + 'x'.repeat(800), { ok: false, status: 429 });
    const client = buildClient();
    await expect(client.runPrompt({ messages: [{ role: 'user', content: 'hi' }] })).rejects.toThrow(
      /Servizio AI temporaneamente saturo/,
    );
  });

  it('throws user-friendly italian message on 400', async () => {
    mockFetchOnce({ error: { message: 'No models provided' } }, { ok: false, status: 400 });
    const client = buildClient();
    await expect(client.runPrompt({ messages: [{ role: 'user', content: 'hi' }] })).rejects.toThrow(
      /configurazione del servizio AI/,
    );
  });

  it('falls back to default model when env var is empty string (not undefined)', async () => {
    const fetchMock = mockFetchOnce({
      model: 'anthropic/claude-haiku-4.5',
      choices: [{ message: { role: 'assistant', content: 'r' }, finish_reason: 'stop' }],
      usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
    });
    const client = buildClient({ OPENROUTER_DEFAULT_MODEL: '' });
    await client.runPrompt({ messages: [{ role: 'user', content: 'hi' }] });
    const body = JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string) as { model: string };
    expect(body.model).toBe('anthropic/claude-haiku-4.5');
  });

  it('throws when response has no choices', async () => {
    mockFetchOnce({ model: 'm', choices: [] });
    const client = buildClient();
    await expect(client.runPrompt({ messages: [{ role: 'user', content: 'hi' }] })).rejects.toThrow(/no choices/);
  });
});
