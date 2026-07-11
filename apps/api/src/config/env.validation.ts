const REQUIRED_ENV_VARS = ['APP_URL'] as const;

const EXAMPLE_ENCRYPTION_KEYS = [
  'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2',
  'f0e1d2c3b4a5968778695a4b3c2d1e0fa1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6',
];

const CRON_FIELD_RANGES: readonly [number, number][] = [
  [0, 59], // minute
  [0, 23], // hour
  [1, 31], // day of month
  [1, 12], // month
  [0, 7], // day of week (0 and 7 both represent Sunday)
];

function isValidCronField(field: string, min: number, max: number): boolean {
  const parts = field.split(',');
  return parts.every((part) => {
    const stepParts = part.split('/');
    if (stepParts.length > 2) {
      return false;
    }
    const base = stepParts[0] ?? '';
    const step = stepParts[1];
    if (step !== undefined && (!/^\d+$/.test(step) || Number(step) === 0)) {
      return false;
    }
    if (base === '*') {
      return true;
    }
    const rangeParts = base.split('-');
    if (rangeParts.length > 2) {
      return false;
    }
    return rangeParts.every((v) => /^\d+$/.test(v) && Number(v) >= min && Number(v) <= max);
  });
}

export function isValidCronExpression(value: string): boolean {
  const fields = value.trim().split(/\s+/);
  if (fields.length !== 5) {
    return false;
  }
  return fields.every((field, i) => {
    const range = CRON_FIELD_RANGES[i];
    return range !== undefined && isValidCronField(field, range[0], range[1]);
  });
}

function rejectExampleKey(config: Record<string, unknown>, envVar: string): void {
  const value = config[envVar];
  if (typeof value === 'string' && EXAMPLE_ENCRYPTION_KEYS.includes(value)) {
    throw new Error(`${envVar} contains an example value — generate a unique key with: openssl rand -hex 32`);
  }
}

export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  for (const key of REQUIRED_ENV_VARS) {
    if (!config[key]) {
      throw new Error(`Missing required environment variable: ${key}`);
    }
  }

  if (config['NODE_ENV'] === 'production') {
    rejectExampleKey(config, 'ENCRYPTION_KEY');
    rejectExampleKey(config, 'BACKUP_ENCRYPTION_KEY');
    if (!config['OPENROUTER_API_KEY']) {
      throw new Error('Missing required environment variable: OPENROUTER_API_KEY');
    }
  }

  const cronValue = config['STALE_CHECK_CRON'];
  if (typeof cronValue === 'string' && cronValue.length > 0 && !isValidCronExpression(cronValue)) {
    throw new Error(
      `Invalid cron expression in STALE_CHECK_CRON: "${cronValue}". Expected 5-field cron format (e.g. "0 8 * * 1")`,
    );
  }

  return config;
}
