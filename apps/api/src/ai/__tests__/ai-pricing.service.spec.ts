import { AiPricingService } from '../ai-pricing.service';

interface MockRedis {
  get: jest.Mock;
  set: jest.Mock;
}

function buildService(
  opts: {
    cached?: string | null;
    fetchPayload?: unknown;
    fetchOk?: boolean;
    fetchThrow?: boolean;
  } = {},
): {
  service: AiPricingService;
  redis: MockRedis;
  fetchMock: jest.Mock;
} {
  const redis: MockRedis = {
    get: jest.fn(() => Promise.resolve(opts.cached ?? null)),
    set: jest.fn(() => Promise.resolve('OK')),
  };
  const config = { get: jest.fn(() => 'https://router.test/api/v1') } as any;
  const fetchMock = jest.fn(() => {
    if (opts.fetchThrow) {
      return Promise.reject(new Error('network'));
    }
    return Promise.resolve({
      ok: opts.fetchOk ?? true,
      status: opts.fetchOk === false ? 500 : 200,
      json: () => Promise.resolve(opts.fetchPayload ?? { data: [] }),
    } as unknown as Response);
  });
  global.fetch = fetchMock as unknown as typeof fetch;
  const service = new AiPricingService(config, redis as any);
  return { service, redis, fetchMock };
}

afterEach(() => {
  delete (global as { fetch?: typeof fetch }).fetch;
});

describe('AiPricingService', () => {
  describe('getCostUsd', () => {
    it('returns 0 when both tokens are zero', async () => {
      const { service, fetchMock } = buildService();
      expect(await service.getCostUsd('anthropic/claude-3-haiku', 0, 0)).toBe(0);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('returns 0 when model is empty', async () => {
      const { service } = buildService();
      expect(await service.getCostUsd('', 100, 100)).toBe(0);
    });

    it('uses cached pricing when redis has value', async () => {
      const cached = JSON.stringify({
        'anthropic/claude-3-haiku': { input: 0.00000025, output: 0.00000125 },
      });
      const { service, fetchMock } = buildService({ cached });
      const cost = await service.getCostUsd('anthropic/claude-3-haiku', 1_000_000, 500_000);
      expect(cost).toBeCloseTo(1_000_000 * 0.00000025 + 500_000 * 0.00000125, 6);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('fetches from openrouter on cache miss and caches result', async () => {
      const { service, redis, fetchMock } = buildService({
        cached: null,
        fetchPayload: {
          data: [
            { id: 'anthropic/claude-3-haiku', pricing: { prompt: '0.00000025', completion: '0.00000125' } },
            { id: 'openai/gpt-4o-mini', pricing: { prompt: '0.00000015', completion: '0.0000006' } },
          ],
        },
      });
      const cost = await service.getCostUsd('anthropic/claude-3-haiku', 1_000_000, 0);
      expect(cost).toBeCloseTo(0.25, 6);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(redis.set).toHaveBeenCalledWith('ai:pricing:openrouter', expect.any(String), 'EX', 7 * 24 * 60 * 60);
    });

    it('returns 0 when openrouter fetch fails', async () => {
      const { service } = buildService({ cached: null, fetchOk: false });
      expect(await service.getCostUsd('anthropic/claude-3-haiku', 1000, 1000)).toBe(0);
    });

    it('returns 0 when openrouter fetch throws', async () => {
      const { service } = buildService({ cached: null, fetchThrow: true });
      expect(await service.getCostUsd('anthropic/claude-3-haiku', 1000, 1000)).toBe(0);
    });

    it('returns 0 for unknown model even with cache', async () => {
      const cached = JSON.stringify({
        'anthropic/claude-3-haiku': { input: 0.00000025, output: 0.00000125 },
      });
      const { service } = buildService({ cached });
      expect(await service.getCostUsd('unknown/model-x', 1000, 1000)).toBe(0);
    });

    it('strips suffix after colon (provider tags)', async () => {
      const cached = JSON.stringify({
        'anthropic/claude-3-haiku': { input: 0.00000025, output: 0.00000125 },
      });
      const { service } = buildService({ cached });
      const cost = await service.getCostUsd('anthropic/claude-3-haiku:beta', 1000, 1000);
      expect(cost).toBeGreaterThan(0);
    });

    it('skips models with malformed pricing', async () => {
      const { service, fetchMock } = buildService({
        cached: null,
        fetchPayload: {
          data: [
            { id: 'broken/model', pricing: { prompt: 'NaN', completion: 'x' } },
            { id: 'good/model', pricing: { prompt: '0.001', completion: '0.002' } },
          ],
        },
      });
      expect(await service.getCostUsd('broken/model', 1000, 1000)).toBe(0);
      const cost = await service.getCostUsd('good/model', 1000, 1000);
      expect(cost).toBeCloseTo(1000 * 0.001 + 1000 * 0.002, 6);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('refresh', () => {
    it('forces a fetch and stores fresh result in redis', async () => {
      const { service, redis, fetchMock } = buildService({
        cached: null,
        fetchPayload: {
          data: [{ id: 'm/x', pricing: { prompt: '0.001', completion: '0.002' } }],
        },
      });
      await service.refresh();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(redis.set).toHaveBeenCalled();
    });
  });
});
