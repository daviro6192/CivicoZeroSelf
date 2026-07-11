import { request, type APIRequestContext } from '@playwright/test';
import { CREDENTIALS, type Role } from './auth';

const API_BASE = 'http://localhost:41002/api/v1';

export class ApiClient {
  private accessToken: string | null = null;
  private ctx: APIRequestContext | null = null;

  async init(): Promise<void> {
    this.ctx = await request.newContext({ baseURL: API_BASE });
  }

  async loginAs(role: Role): Promise<void> {
    if (!this.ctx) {
      throw new Error('call init() first');
    }
    const { email, password } = CREDENTIALS[role];
    const res = await this.ctx.post('/auth/login', {
      data: { email, password, turnstileToken: 'bypass' },
    });
    if (!res.ok()) {
      throw new Error(`login failed: ${String(res.status())}`);
    }
    const body = (await res.json()) as { accessToken: string };
    this.accessToken = body.accessToken;
  }

  async get<T = unknown>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  async post<T = unknown>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  async patch<T = unknown>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PATCH', path, body);
  }

  async delete<T = unknown>(path: string): Promise<T> {
    return this.request<T>('DELETE', path);
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    if (!this.ctx) {
      throw new Error('call init() first');
    }
    const res = await this.ctx.fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(this.accessToken ? { Authorization: `Bearer ${this.accessToken}` } : {}),
      },
      data: body,
    });
    if (!res.ok()) {
      throw new Error(`${method} ${path} failed: ${String(res.status())}`);
    }
    return res.status() === 204 ? (undefined as T) : ((await res.json()) as T);
  }

  async dispose(): Promise<void> {
    await this.ctx?.dispose();
  }
}
