import { ForbiddenException, HttpException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AiQuotaGuard, AI_OPERATION_KEY } from '../ai-quota.guard';

const STUDIO_ID = '00000000-0000-0000-0000-000000000001';

interface MockedHeaders {
  [k: string]: string;
}

function buildContext(opts: { operation?: string; studioId?: string | null }): {
  ctx: any;
  headers: MockedHeaders;
} {
  const headers: MockedHeaders = {};
  const ctx = {
    getHandler: jest.fn(() => 'handler'),
    switchToHttp: () => ({
      getRequest: () => ({ user: opts.studioId === undefined ? undefined : { studioId: opts.studioId } }),
      getResponse: () => ({
        setHeader: (k: string, v: string) => {
          headers[k] = v;
        },
      }),
    }),
  };
  return { ctx, headers };
}

function buildGuard(opts: { operation?: string; resolveLimit?: number; used?: number }): {
  guard: AiQuotaGuard;
  reflector: Reflector;
} {
  const reflector = {
    get: jest.fn((key: string) => (key === AI_OPERATION_KEY ? opts.operation : undefined)),
  } as unknown as Reflector;
  const aiQuota = {
    resolveLimit: jest.fn(() => Promise.resolve(opts.resolveLimit ?? 0)),
    getUsage: jest.fn(() =>
      Promise.resolve({
        operationType: opts.operation,
        used: opts.used ?? 0,
        limit: opts.resolveLimit ?? 0,
        remaining: Math.max(0, (opts.resolveLimit ?? 0) - (opts.used ?? 0)),
      }),
    ),
  };
  const guard = new AiQuotaGuard(reflector, aiQuota as any);
  return { guard, reflector };
}

describe('AiQuotaGuard', () => {
  it('passes when no operation metadata is set on the handler', async () => {
    const { guard } = buildGuard({});
    const { ctx } = buildContext({});
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
  });

  it('throws NO_STUDIO when user has no studio', async () => {
    const { guard } = buildGuard({ operation: 'document_analysis', resolveLimit: 50 });
    const { ctx } = buildContext({ operation: 'document_analysis', studioId: null });
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('throws AI_MODULE_NOT_ACTIVE (403) when limit is zero', async () => {
    const { guard } = buildGuard({ operation: 'document_analysis', resolveLimit: 0 });
    const { ctx } = buildContext({ operation: 'document_analysis', studioId: STUDIO_ID });
    await expect(guard.canActivate(ctx)).rejects.toThrow(ForbiddenException);
  });

  it('throws AI_QUOTA_EXCEEDED (429) when used >= limit', async () => {
    const { guard } = buildGuard({ operation: 'document_analysis', resolveLimit: 5, used: 5 });
    const { ctx, headers } = buildContext({ operation: 'document_analysis', studioId: STUDIO_ID });
    await expect(guard.canActivate(ctx)).rejects.toMatchObject({
      constructor: HttpException,
      response: { code: 'AI_QUOTA_EXCEEDED' },
    });
    expect(headers['X-AI-Quota-Limit']).toBe('5');
    expect(headers['X-AI-Quota-Remaining']).toBe('0');
    expect(headers['X-AI-Quota-Reset']).toMatch(/^\d{4}-\d{2}-01T00:00:00\.000Z$/);
  });

  it('passes and sets headers when within quota', async () => {
    const { guard } = buildGuard({ operation: 'document_analysis', resolveLimit: 50, used: 12 });
    const { ctx, headers } = buildContext({ operation: 'document_analysis', studioId: STUDIO_ID });
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(headers['X-AI-Quota-Limit']).toBe('50');
    expect(headers['X-AI-Quota-Remaining']).toBe('38');
    expect(headers['X-AI-Quota-Reset']).toMatch(/^\d{4}-\d{2}-01T00:00:00\.000Z$/);
  });
});
