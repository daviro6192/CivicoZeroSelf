import { Injectable } from '@nestjs/common';
import { StorageService } from './storage.service';

@Injectable()
export class InMemoryStorageService implements StorageService {
  private store = new Map<string, Buffer>();

  put(key: string, body: Buffer, _contentType: string): Promise<void> {
    this.store.set(key, Buffer.from(body));
    return Promise.resolve();
  }

  get(key: string): Promise<Buffer> {
    const value = this.store.get(key);
    if (!value) {
      return Promise.reject(new Error(`Object ${key} not found`));
    }
    return Promise.resolve(value);
  }

  delete(key: string): Promise<void> {
    this.store.delete(key);
    return Promise.resolve();
  }

  exists(key: string): Promise<boolean> {
    return Promise.resolve(this.store.has(key));
  }

  reset(): void {
    this.store.clear();
  }
}
