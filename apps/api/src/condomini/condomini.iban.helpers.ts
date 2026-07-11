import type { CondominoIbanInputDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

type IbanRow = { condominoId: string; iban: string; label: string | null };

function cleanInput(ibans: CondominoIbanInputDto[], condominoId: string): IbanRow[] {
  return ibans
    .filter((i) => i.iban.trim().length > 0)
    .map((i) => ({ condominoId, iban: i.iban.trim(), label: i.label?.trim() || null }));
}

export async function createCondominoIbans(
  prisma: PrismaService,
  condominoId: string,
  ibans: CondominoIbanInputDto[] | undefined,
): Promise<void> {
  if (!ibans || ibans.length === 0) {
    return;
  }
  const rows = cleanInput(ibans, condominoId);
  if (rows.length === 0) {
    return;
  }
  await prisma.client.condominoIban.createMany({ data: rows });
}

export async function replaceCondominoIbans(
  tx: Pick<PrismaService['client'], 'condominoIban'>,
  condominoId: string,
  ibans: CondominoIbanInputDto[],
): Promise<void> {
  await tx.condominoIban.deleteMany({ where: { condominoId } });
  const rows = cleanInput(ibans, condominoId);
  if (rows.length > 0) {
    await tx.condominoIban.createMany({ data: rows });
  }
}
