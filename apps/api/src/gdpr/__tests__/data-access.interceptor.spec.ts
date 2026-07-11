import { of } from 'rxjs';
import { DataAccessInterceptor } from '../data-access.interceptor';

function createMocks() {
  return {
    gdprService: {
      logAccess: jest.fn(() => Promise.resolve()),
    },
  };
}

function mockContext(user: { id: string; role: string } | undefined, method: string, url: string): any {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        user,
        method,
        originalUrl: url,
        ip: '1.2.3.4',
        headers: {},
      }),
    }),
  };
}

function mockHandler(value: unknown = { ok: true }): any {
  return { handle: () => of(value) };
}

describe('DataAccessInterceptor', () => {
  let interceptor: DataAccessInterceptor;
  let mocks: ReturnType<typeof createMocks>;

  beforeEach(() => {
    mocks = createMocks();
    interceptor = new DataAccessInterceptor(mocks.gdprService as any);
  });

  it('logs access for admin user on GET', (done) => {
    const ctx = mockContext({ id: 'u1', role: 'admin' }, 'GET', '/condomini/123');
    interceptor.intercept(ctx, mockHandler()).subscribe({
      complete: () => {
        expect(mocks.gdprService.logAccess).toHaveBeenCalledWith({
          userId: 'u1',
          action: 'read',
          resource: '/condomini/123',
          ip: '1.2.3.4',
        });
        done();
      },
    });
  });

  it('logs write action for POST', (done) => {
    const ctx = mockContext({ id: 'u1', role: 'staff' }, 'POST', '/condomini');
    interceptor.intercept(ctx, mockHandler()).subscribe({
      complete: () => {
        expect(mocks.gdprService.logAccess).toHaveBeenCalledWith({
          userId: 'u1',
          action: 'write',
          resource: '/condomini',
          ip: '1.2.3.4',
        });
        done();
      },
    });
  });

  it('logs delete action for DELETE', (done) => {
    const ctx = mockContext({ id: 'u1', role: 'superuser' }, 'DELETE', '/condomini/123');
    interceptor.intercept(ctx, mockHandler()).subscribe({
      complete: () => {
        expect(mocks.gdprService.logAccess).toHaveBeenCalledWith({
          userId: 'u1',
          action: 'delete',
          resource: '/condomini/123',
          ip: '1.2.3.4',
        });
        done();
      },
    });
  });

  it('skips logging for non-admin users', (done) => {
    const ctx = mockContext({ id: 'u1', role: 'condomino' }, 'GET', '/condomini/123');
    interceptor.intercept(ctx, mockHandler()).subscribe({
      complete: () => {
        expect(mocks.gdprService.logAccess).not.toHaveBeenCalled();
        done();
      },
    });
  });

  it('skips logging when no user is present', (done) => {
    const ctx = mockContext(undefined, 'GET', '/public');
    interceptor.intercept(ctx, mockHandler()).subscribe({
      complete: () => {
        expect(mocks.gdprService.logAccess).not.toHaveBeenCalled();
        done();
      },
    });
  });
});
