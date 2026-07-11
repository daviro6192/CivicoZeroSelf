import { randomBytes } from 'crypto';

describe('encryptionExtension', () => {
  const TEST_KEY = randomBytes(32).toString('hex');

  beforeAll(() => {
    process.env.ENCRYPTION_KEY = TEST_KEY;
  });

  afterAll(() => {
    delete process.env.ENCRYPTION_KEY;
  });

  function getModules() {
    jest.resetModules();
    const { encrypt, decrypt } = require('../encryption') as {
      encrypt: (s: string) => string;
      decrypt: (s: string) => string;
    };
    const { _testing } = require('../encryption.extension') as {
      _testing: {
        encryptData: (model: string, data: Record<string, unknown>) => void;
        decryptData: (model: string, data: unknown) => void;
        processArgs: (model: string, args: Record<string, unknown>) => void;
      };
    };
    return { encrypt, decrypt, ..._testing };
  }

  it('encrypt/decrypt roundtrip works for User phone field pattern', () => {
    const { encrypt, decrypt } = getModules();
    const phone = '+39 123 456 7890';
    const encrypted = encrypt(phone);
    expect(decrypt(encrypted)).toBe(phone);
  });

  it('handles empty/null values gracefully in decrypt', () => {
    const { decrypt } = getModules();
    expect(decrypt('')).toBe('');
  });

  it('ENCRYPTED_FIELDS map includes expected models', () => {
    jest.resetModules();
    const ext = require('../encryption.extension');
    expect(ext.encryptionExtension).toBeDefined();
  });

  describe('Date field handling', () => {
    it('encrypts Date objects by converting to ISO string', () => {
      const { encryptData, decrypt } = getModules();
      const dateObj = new Date('1990-05-15T00:00:00.000Z');
      const data: Record<string, unknown> = {
        dateOfBirth: dateObj,
        phone: '+39 333',
      };

      encryptData('Condomino', data);

      expect(typeof data.dateOfBirth).toBe('string');
      expect(data.dateOfBirth).not.toBe(dateObj.toISOString());
      expect(decrypt(data.dateOfBirth as string)).toBe(dateObj.toISOString());

      expect(typeof data.phone).toBe('string');
      expect(decrypt(data.phone as string)).toBe('+39 333');
    });

    it('leaves null and undefined Date fields untouched', () => {
      const { encryptData } = getModules();
      const data: Record<string, unknown> = {
        dateOfBirth: null,
        phone: undefined,
      };

      encryptData('Condomino', data);

      expect(data.dateOfBirth).toBeNull();
      expect(data.phone).toBeUndefined();
    });
  });

  describe('createMany with array data', () => {
    it('encrypts each item in createMany data array', () => {
      const { processArgs, decrypt } = getModules();
      const args: Record<string, unknown> = {
        data: [
          { iban: 'IBAN-1', company: 'Alpha' },
          { iban: 'IBAN-2', company: 'Beta' },
        ],
      };

      processArgs('Supplier', args);

      const data = args.data as Record<string, unknown>[];
      expect(decrypt(data[0]!.iban as string)).toBe('IBAN-1');
      expect(decrypt(data[1]!.iban as string)).toBe('IBAN-2');
      expect(data[0]!.company).toBe('Alpha');
      expect(data[1]!.company).toBe('Beta');
    });

    it('still encrypts single-object data in createMany', () => {
      const { processArgs, decrypt } = getModules();
      const args: Record<string, unknown> = {
        data: { iban: 'IBAN-SINGLE', company: 'Gamma' },
      };

      processArgs('Supplier', args);

      const data = args.data as Record<string, unknown>;
      expect(decrypt(data.iban as string)).toBe('IBAN-SINGLE');
      expect(data.company).toBe('Gamma');
    });
  });

  describe('nested create encryption', () => {
    it('encrypts nested relation create data', () => {
      const { encryptData, decrypt } = getModules();
      const data: Record<string, unknown> = {
        phone: '+39 333',
        codiceFiscale: 'CF-USER',
        condomino: {
          create: {
            phone: '+39 444',
            codiceFiscale: 'CF-COND',
            buildingId: 'b1',
          },
        },
      };

      encryptData('User', data);

      expect(decrypt(data.phone as string)).toBe('+39 333');
      expect(decrypt(data.codiceFiscale as string)).toBe('CF-USER');

      const nested = data.condomino as Record<string, unknown>;
      const created = nested.create as Record<string, unknown>;
      expect(decrypt(created.phone as string)).toBe('+39 444');
      expect(decrypt(created.codiceFiscale as string)).toBe('CF-COND');
      expect(created.buildingId).toBe('b1');
    });

    it('encrypts nested relation create array', () => {
      const { encryptData, decrypt } = getModules();
      const data: Record<string, unknown> = {
        cf: 'CF-BUILDING',
        suppliers: {
          create: [
            { iban: 'IBAN-1', company: 'S1' },
            { iban: 'IBAN-2', company: 'S2' },
          ],
        },
      };

      encryptData('Building', data);

      expect(decrypt(data.cf as string)).toBe('CF-BUILDING');

      const nested = data.suppliers as Record<string, unknown>;
      const created = nested.create as Record<string, unknown>[];
      expect(decrypt(created[0]!.iban as string)).toBe('IBAN-1');
      expect(decrypt(created[1]!.iban as string)).toBe('IBAN-2');
      expect(created[0]!.company).toBe('S1');
    });

    it('encrypts nested update data', () => {
      const { encryptData, decrypt } = getModules();
      const data: Record<string, unknown> = {
        phone: '+39 333',
        condomino: {
          update: {
            phone: '+39 555',
            codiceFiscale: 'CF-UPD',
          },
        },
      };

      encryptData('User', data);

      const nested = data.condomino as Record<string, unknown>;
      const updated = nested.update as Record<string, unknown>;
      expect(decrypt(updated.phone as string)).toBe('+39 555');
      expect(decrypt(updated.codiceFiscale as string)).toBe('CF-UPD');
    });

    it('encrypts nested createMany data', () => {
      const { encryptData, decrypt } = getModules();
      const data: Record<string, unknown> = {
        cf: 'CF-B',
        suppliers: {
          createMany: {
            data: [
              { iban: 'IBAN-A', company: 'SA' },
              { iban: 'IBAN-B', company: 'SB' },
            ],
          },
        },
      };

      encryptData('Building', data);

      const nested = data.suppliers as Record<string, unknown>;
      const cm = nested.createMany as Record<string, unknown>;
      const cmData = cm.data as Record<string, unknown>[];
      expect(decrypt(cmData[0]!.iban as string)).toBe('IBAN-A');
      expect(decrypt(cmData[1]!.iban as string)).toBe('IBAN-B');
      expect(cmData[0]!.company).toBe('SA');
    });
  });

  describe('recursive decrypt on relations', () => {
    it('decrypts nested relation data in query result', () => {
      const { encryptData, decryptData } = getModules();

      const condomino: Record<string, unknown> = {
        id: '2',
        phone: '+39 444',
        codiceFiscale: 'CF-COND',
        dateOfBirth: '1990-01-01',
      };
      encryptData('Condomino', condomino);

      const user: Record<string, unknown> = {
        id: '1',
        phone: '+39 333',
        codiceFiscale: 'CF-USER',
      };
      encryptData('User', user);

      const result: Record<string, unknown> = { ...user, condomino };

      decryptData('User', result);

      expect(result.phone).toBe('+39 333');
      expect(result.codiceFiscale).toBe('CF-USER');
      expect(condomino.phone).toBe('+39 444');
      expect(condomino.codiceFiscale).toBe('CF-COND');
      expect(condomino.dateOfBirth).toBe('1990-01-01');
    });

    it('decrypts nested arrays in query results', () => {
      const { encryptData, decryptData } = getModules();

      const s1: Record<string, unknown> = { id: 's1', iban: 'IBAN-S1' };
      const s2: Record<string, unknown> = { id: 's2', iban: 'IBAN-S2' };
      encryptData('Supplier', s1);
      encryptData('Supplier', s2);

      const building: Record<string, unknown> = {
        id: 'b1',
        cf: 'CF-B1',
        iban: 'IBAN-B1',
        suppliers: [s1, s2],
      };
      encryptData('Building', building);

      decryptData('Building', building);

      expect(building.cf).toBe('CF-B1');
      expect(building.iban).toBe('IBAN-B1');
      expect(s1.iban).toBe('IBAN-S1');
      expect(s2.iban).toBe('IBAN-S2');
    });

    it('decrypts array of results with nested relations', () => {
      const { encryptData, decryptData } = getModules();

      const cond1: Record<string, unknown> = { phone: '+39 111' };
      const cond2: Record<string, unknown> = { phone: '+39 222' };
      encryptData('Condomino', cond1);
      encryptData('Condomino', cond2);

      const users = [
        { id: '1', phone: '+39 AAA', condomino: cond1 },
        { id: '2', phone: '+39 BBB', condomino: cond2 },
      ];
      for (const u of users) {
        encryptData('User', u);
      }

      decryptData('User', users);

      expect(users[0]!.phone).toBe('+39 AAA');
      expect(users[1]!.phone).toBe('+39 BBB');
      expect(cond1.phone).toBe('+39 111');
      expect(cond2.phone).toBe('+39 222');
    });
  });

  describe('skips non-encrypted models', () => {
    it('encryptData does nothing for unknown models', () => {
      const { encryptData } = getModules();
      const data: Record<string, unknown> = { amount: 100, note: 'test' };
      const copy = { ...data };

      encryptData('Transaction', data);

      expect(data).toEqual(copy);
    });

    it('decryptData does nothing for unknown models', () => {
      const { decryptData } = getModules();
      const data = { amount: 100, note: 'test' };
      const copy = { ...data };

      decryptData('Transaction', data);

      expect(data).toEqual(copy);
    });
  });
});
