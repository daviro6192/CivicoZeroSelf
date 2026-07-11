import { AdminAiConfigController } from '../admin-ai-config.controller';

function makeReq(userId = 'su-1') {
  return { user: { id: userId, role: 'superuser' } } as unknown as never;
}

describe('AdminAiConfigController', () => {
  const detail = {
    operationType: 'balance_summary' as const,
    systemPrompt: 'sys',
    userPromptInstruction: 'usr',
    model: '',
    updatedById: null,
    updatedAt: null,
    isDefault: true,
  };

  const aiConfig = {
    listAll: jest.fn().mockResolvedValue([detail]),
    getDetail: jest.fn().mockResolvedValue(detail),
    upsert: jest.fn().mockResolvedValue({ ...detail, isDefault: false, updatedById: 'su-1' }),
    reset: jest.fn().mockResolvedValue(detail),
  };
  const openRouter = {
    runPrompt: jest.fn().mockResolvedValue({
      content: 'test-output',
      modelUsed: 'anthropic/claude-haiku-4.5',
      tokensIn: 10,
      tokensOut: 20,
    }),
  };
  const pricing = {
    getCostUsd: jest.fn().mockResolvedValue(0.0012),
  };
  const controller = new AdminAiConfigController(aiConfig as never, openRouter as never, pricing as never);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('list returns all configs as DTOs', async () => {
    const out = await controller.list();
    expect(out).toHaveLength(1);
    expect(out[0]?.operationType).toBe('balance_summary');
    expect(out[0]?.isDefault).toBe(true);
  });

  it('getOne validates operation type', async () => {
    await expect(controller.getOne('not-a-type')).rejects.toThrow();
  });

  it('getOne returns DTO for valid type', async () => {
    const out = await controller.getOne('balance_summary');
    expect(out.systemPrompt).toBe('sys');
  });

  it('update passes user id and DTO fields to service', async () => {
    await controller.update(
      'balance_summary',
      { systemPrompt: 'new-sys', userPromptInstruction: 'new-usr', model: 'm-x' },
      makeReq('admin-1'),
    );
    expect(aiConfig.upsert).toHaveBeenCalledWith(
      'balance_summary',
      { systemPrompt: 'new-sys', userPromptInstruction: 'new-usr', model: 'm-x' },
      'admin-1',
    );
  });

  it('reset delegates to service', async () => {
    await controller.reset('bulk_import');
    expect(aiConfig.reset).toHaveBeenCalledWith('bulk_import');
  });

  it('test runs prompt and returns cost', async () => {
    const out = await controller.test('balance_summary', {
      systemPrompt: 'sys',
      userPromptInstruction: 'usr',
      model: 'mm',
      samplePayload: 'payload',
    });
    expect(openRouter.runPrompt).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'mm',
        messages: [
          { role: 'system', content: 'sys' },
          { role: 'user', content: 'payload\n\nusr' },
        ],
      }),
    );
    expect(out.costUsd).toBe(0.0012);
    expect(out.modelUsed).toBe('anthropic/claude-haiku-4.5');
  });

  it('test omits model when empty string', async () => {
    await controller.test('balance_summary', {
      systemPrompt: 'sys',
      userPromptInstruction: 'usr',
      model: '',
    });
    expect(openRouter.runPrompt).toHaveBeenCalledWith(expect.objectContaining({ model: undefined }));
  });
});
