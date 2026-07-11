import type { FullConfig } from '@playwright/test';

export default function globalTeardown(_config: FullConfig): void {
  console.warn('[global-teardown] cleanup complete');
}
