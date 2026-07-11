import { BadRequestException } from '@nestjs/common';
import { ensureDefaultChart, resolveAccountIds, seedDefaultChart, syncDefaultChart } from '../posting.helpers';
import { DEFAULT_CHART, ACCOUNT_CODES } from '../chart-of-accounts';

function fullChart(except: string[] = []): { id: string; code: string }[] {
  return DEFAULT_CHART.flatMap((group) => [
    { id: `g-${group.code}`, code: group.code },
    ...group.children
      .filter((child) => !except.includes(child.code))
      .map((child) => ({ id: `a-${child.code}`, code: child.code })),
  ]);
}

function createClient(existingCount: number, accounts: { code: string; id: string }[]) {
  return {
    account: {
      count: jest.fn(() => Promise.resolve(existingCount)),
      create: jest.fn(() => Promise.resolve({ id: 'parent1' })),
      createMany: jest.fn(() => Promise.resolve({ count: 5 })),
      findMany: jest.fn(() => Promise.resolve(accounts)),
    },
  };
}

describe('seedDefaultChart', () => {
  it('creates every group with its children', async () => {
    const client = createClient(0, []);
    await seedDefaultChart(client as never, 'b1');
    expect(client.account.create).toHaveBeenCalledTimes(DEFAULT_CHART.length);
    expect(client.account.createMany).toHaveBeenCalledTimes(DEFAULT_CHART.length);
  });
});

describe('ensureDefaultChart', () => {
  it('seeds when the building has no accounts', async () => {
    const client = createClient(0, []);
    await ensureDefaultChart(client as never, 'b1');
    expect(client.account.create).toHaveBeenCalled();
  });

  it('does nothing when accounts already exist', async () => {
    const client = createClient(10, []);
    await ensureDefaultChart(client as never, 'b1');
    expect(client.account.create).not.toHaveBeenCalled();
  });
});

describe('syncDefaultChart', () => {
  it('creates only the missing children under their existing groups', async () => {
    const missing = [ACCOUNT_CODES.redditiPartiComuni, ACCOUNT_CODES.canoneUnico];
    const client = createClient(10, fullChart(missing));
    const created = await syncDefaultChart(client as never, 'b1');
    expect(created).toBe(2);
    expect(client.account.create).not.toHaveBeenCalled();
    const rows = (client.account.createMany as jest.Mock).mock.calls.flatMap(
      (call) => (call[0] as { data: { code: string; parentId: string }[] }).data,
    );
    expect(rows.map((row) => row.code).sort()).toEqual([...missing].sort());
    expect(rows.find((row) => row.code === ACCOUNT_CODES.redditiPartiComuni)?.parentId).toBe('g-4');
    expect(rows.find((row) => row.code === ACCOUNT_CODES.canoneUnico)?.parentId).toBe('g-5');
  });

  it('does nothing when the chart is complete', async () => {
    const client = createClient(10, fullChart());
    const created = await syncDefaultChart(client as never, 'b1');
    expect(created).toBe(0);
    expect(client.account.create).not.toHaveBeenCalled();
    expect(client.account.createMany).not.toHaveBeenCalled();
  });
});

describe('resolveAccountIds', () => {
  it('maps codes to account ids', async () => {
    const client = createClient(10, [
      { code: ACCOUNT_CODES.banca, id: 'a-banca' },
      { code: ACCOUNT_CODES.creditiCondomini, id: 'a-crediti' },
    ]);
    const map = await resolveAccountIds(client as never, 'b1', [ACCOUNT_CODES.banca, ACCOUNT_CODES.creditiCondomini]);
    expect(map.get(ACCOUNT_CODES.banca)).toBe('a-banca');
    expect(map.get(ACCOUNT_CODES.creditiCondomini)).toBe('a-crediti');
  });

  it('syncs newly introduced default codes on existing charts', async () => {
    const client = createClient(10, []);
    (client.account.findMany as jest.Mock)
      .mockResolvedValueOnce([{ code: ACCOUNT_CODES.banca, id: 'a-banca' }])
      .mockResolvedValueOnce(fullChart([ACCOUNT_CODES.redditiPartiComuni]))
      .mockResolvedValueOnce([
        { code: ACCOUNT_CODES.banca, id: 'a-banca' },
        { code: ACCOUNT_CODES.redditiPartiComuni, id: 'a-redditi' },
      ]);
    const map = await resolveAccountIds(client as never, 'b1', [ACCOUNT_CODES.banca, ACCOUNT_CODES.redditiPartiComuni]);
    expect(map.get(ACCOUNT_CODES.redditiPartiComuni)).toBe('a-redditi');
    expect(client.account.createMany).toHaveBeenCalledTimes(1);
  });

  it('throws when a required code is missing', async () => {
    const client = createClient(10, [{ code: ACCOUNT_CODES.banca, id: 'a-banca' }]);
    await expect(
      resolveAccountIds(client as never, 'b1', [ACCOUNT_CODES.banca, ACCOUNT_CODES.creditiCondomini]),
    ).rejects.toThrow(BadRequestException);
  });
});
