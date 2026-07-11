import { Prisma } from '@prisma/client';
import { encrypt, decrypt } from './encryption';

const ENCRYPTED_FIELDS: Record<string, string[]> = {
  User: ['phone', 'codiceFiscale', 'totpSecret'],
  Condomino: ['phone', 'codiceFiscale', 'dateOfBirth', 'placeOfBirth', 'residenza'],
  CondominoIban: ['iban'],
  Supplier: ['iban', 'codiceFiscale'],
  Building: ['cf', 'iban'],
  SmtpConfig: ['smtpPassword'],
  BuildingAccessRequest: ['phone', 'codiceFiscale'],
};

const RELATION_TO_MODEL: Record<string, string> = {
  user: 'User',
  condomino: 'Condomino',
  ibans: 'CondominoIban',
  supplier: 'Supplier',
  suppliers: 'Supplier',
  building: 'Building',
  smtpConfig: 'SmtpConfig',
};

function coerceToString(value: unknown): string | null {
  if (typeof value === 'string') {
    return value;
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return null;
}

function encryptData(model: string, data: Record<string, unknown>): void {
  const fields = ENCRYPTED_FIELDS[model];
  if (!fields) {
    return;
  }
  for (const field of fields) {
    const str = coerceToString(data[field]);
    if (str) {
      data[field] = encrypt(str);
    }
  }
  encryptNestedRelations(data);
}

function encryptOneOrMany(model: string, value: unknown): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      encryptData(model, item as Record<string, unknown>);
    }
  } else if (value && typeof value === 'object') {
    encryptData(model, value as Record<string, unknown>);
  }
}

function encryptUpdateItems(model: string, value: unknown): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      const upd = item as Record<string, unknown>;
      encryptData(model, (upd.data ?? upd) as Record<string, unknown>);
    }
  } else if (value && typeof value === 'object') {
    encryptData(model, value as Record<string, unknown>);
  }
}

function encryptNestedRelations(data: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(data)) {
    const relatedModel = RELATION_TO_MODEL[key];
    if (!relatedModel || !value || typeof value !== 'object') {
      continue;
    }
    const nested = value as Record<string, unknown>;
    if (nested.create) {
      encryptOneOrMany(relatedModel, nested.create);
    }
    if (nested.update) {
      encryptUpdateItems(relatedModel, nested.update);
    }
    if (nested.createMany) {
      const cm = nested.createMany as Record<string, unknown>;
      encryptOneOrMany(relatedModel, cm.data);
    }
  }
}

function decryptFields(record: Record<string, unknown>, fields: string[]): void {
  for (const field of fields) {
    const val = record[field];
    if (typeof val === 'string' && val) {
      record[field] = decrypt(val);
    }
  }
}

function decryptRelations(record: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(record)) {
    const relatedModel = RELATION_TO_MODEL[key];
    if (!relatedModel || !value || typeof value !== 'object') {
      continue;
    }
    decryptData(relatedModel, value);
  }
}

function decryptData(model: string, data: unknown): void {
  if (!data) {
    return;
  }
  if (Array.isArray(data)) {
    for (const item of data) {
      decryptData(model, item);
    }
    return;
  }
  if (typeof data !== 'object') {
    return;
  }
  const record = data as Record<string, unknown>;
  const fields = ENCRYPTED_FIELDS[model];
  if (fields) {
    decryptFields(record, fields);
  }
  decryptRelations(record);
}

function processArgs(model: string, args: Record<string, unknown>): void {
  if (args.data) {
    if (Array.isArray(args.data)) {
      for (const item of args.data) {
        encryptData(model, item as Record<string, unknown>);
      }
    } else {
      encryptData(model, args.data as Record<string, unknown>);
    }
  }
  const data = args.data as Record<string, unknown> | undefined;
  if (data?.create) {
    encryptData(model, data.create as Record<string, unknown>);
  }
  if (data?.update) {
    encryptData(model, data.update as Record<string, unknown>);
  }
}

const WRITE_OPERATIONS = ['create', 'update', 'upsert', 'createMany', 'updateMany'];
const READ_OPERATIONS = ['findUnique', 'findFirst', 'findMany', 'findUniqueOrThrow', 'findFirstOrThrow'];

export const _testing = { encryptData, decryptData, processArgs };

export const encryptionExtension = Prisma.defineExtension({
  name: 'encryption',
  query: {
    $allModels: {
      async $allOperations({ model, operation, args, query }) {
        const modelName = model as string;
        if (!ENCRYPTED_FIELDS[modelName]) {
          return query(args);
        }

        if (WRITE_OPERATIONS.includes(operation)) {
          processArgs(modelName, args as Record<string, unknown>);
        }

        const result = await query(args);

        if (READ_OPERATIONS.includes(operation) || WRITE_OPERATIONS.includes(operation)) {
          decryptData(modelName, result);
        }

        return result;
      },
    },
  },
});
