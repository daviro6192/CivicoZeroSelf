import { BadRequestException } from '@nestjs/common';
import { DEFAULT_CHART } from './chart-of-accounts';
import { JournalClient } from './journal.service';

export async function seedDefaultChart(client: JournalClient, buildingId: string): Promise<void> {
  for (const group of DEFAULT_CHART) {
    const parent = await client.account.create({
      data: { buildingId, code: group.code, name: group.name, type: group.type },
    });
    await client.account.createMany({
      data: group.children.map((child) => ({
        buildingId,
        code: child.code,
        name: child.name,
        type: group.type,
        parentId: parent.id,
      })),
    });
  }
}

export async function ensureDefaultChart(client: JournalClient, buildingId: string): Promise<void> {
  const existing = await client.account.count({ where: { buildingId } });
  if (existing === 0) {
    await seedDefaultChart(client, buildingId);
  }
}

// Adds the default-chart accounts still missing on an already-seeded chart
// (defaults introduced after the building was created). Soft-deleted accounts
// keep their code, so they are not recreated.
export async function syncDefaultChart(client: JournalClient, buildingId: string): Promise<number> {
  const existing = await client.account.findMany({ where: { buildingId } });
  const byCode = new Map(existing.map((account) => [account.code, account]));
  let created = 0;
  for (const group of DEFAULT_CHART) {
    let parent = byCode.get(group.code);
    if (!parent) {
      parent = await client.account.create({
        data: { buildingId, code: group.code, name: group.name, type: group.type },
      });
      created++;
    }
    const missing = group.children.filter((child) => !byCode.has(child.code));
    if (missing.length > 0) {
      await client.account.createMany({
        data: missing.map((child) => ({
          buildingId,
          code: child.code,
          name: child.name,
          type: group.type,
          parentId: parent.id,
        })),
      });
      created += missing.length;
    }
  }
  return created;
}

// Resolve well-known account codes to ids, seeding the default chart on first
// use and syncing newly introduced default accounts on existing charts.
export async function resolveAccountIds(
  client: JournalClient,
  buildingId: string,
  codes: string[],
): Promise<Map<string, string>> {
  await ensureDefaultChart(client, buildingId);
  let accounts = await client.account.findMany({
    where: { buildingId, code: { in: codes }, isActive: true },
  });
  if (new Set(accounts.map((account) => account.code)).size < new Set(codes).size) {
    await syncDefaultChart(client, buildingId);
    accounts = await client.account.findMany({
      where: { buildingId, code: { in: codes }, isActive: true },
    });
  }
  const byCode = new Map(accounts.map((account) => [account.code, account.id]));
  const missing = codes.filter((code) => !byCode.has(code));
  if (missing.length > 0) {
    throw new BadRequestException('ACCOUNT_CODE_MISSING');
  }
  return byCode;
}
