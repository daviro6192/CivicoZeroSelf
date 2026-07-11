import { execSync } from 'node:child_process';
import path from 'node:path';

const REPO_ROOT = path.resolve(__dirname, '../../../..');

export function resetDatabase(): void {
  execSync(
    'pnpm --filter @civicozero/api exec dotenv -e .env.test -e .env.test.local -- pnpm tsx prisma/seed-e2e.ts',
    { cwd: REPO_ROOT, stdio: 'pipe' },
  );
}
