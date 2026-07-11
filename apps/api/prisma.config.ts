import path from 'node:path';
import * as fs from 'node:fs';
import { defineConfig } from 'prisma/config';

function loadEnvFromFile(): void {
  const candidates = [
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '.env'),
  ];
  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) {
      continue;
    }
    const content = fs.readFileSync(candidate, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) {
        continue;
      }
      const eq = trimmed.indexOf('=');
      if (eq < 0) {
        continue;
      }
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim();
      if (process.env[key] === undefined || process.env[key] === '') {
        process.env[key] = value;
      }
    }
    break;
  }
}

loadEnvFromFile();

export default defineConfig({
  schema: path.join(__dirname, 'prisma', 'schema'),
  datasource: {
    url: process.env.DATABASE_URL ?? '',
  },
});
