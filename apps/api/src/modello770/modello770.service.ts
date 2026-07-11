import { Injectable, NotFoundException } from '@nestjs/common';
import { Modello770QueryDto, Modello770ResponseDto, Modello770RigaStDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { CODICI_TRIBUTO } from '../f24/withholding-codes';
import { buildModello770Txt } from './modello770.export';

const CENT = 0.005;
// Only withholding tributes belong to the quadro ST: debit f24s generated for
// other taxes (e.g. imu 3918) must not pollute the prospetto.
const WITHHOLDING_TRIBUTES = Object.values(CODICI_TRIBUTO);

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

interface F24LineWithModel {
  codiceTributo: string;
  referenceMonth: number;
  referenceYear: number;
  amount: unknown;
  f24: { dueDate: Date; paidAt: Date | null; state: string };
}

function toRigaSt(line: F24LineWithModel): Modello770RigaStDto {
  return {
    codiceTributo: line.codiceTributo,
    referenceMonth: line.referenceMonth,
    referenceYear: line.referenceYear,
    amount: Number(line.amount),
    dueDate: line.f24.dueDate.toISOString().slice(0, 10),
    paidAt: line.f24.paidAt ? line.f24.paidAt.toISOString().slice(0, 10) : undefined,
    state: line.f24.state,
  };
}

// Prospetto for the modello 770: quadro ST from the generated f24 models,
// balanced against the withholdings applied in the year (saldo zero check).
@Injectable()
export class Modello770Service {
  constructor(private readonly prisma: PrismaService) {}

  async getProspetto(studioId: string, query: Modello770QueryDto): Promise<Modello770ResponseDto> {
    await this.resolveBuilding(query.buildingId, studioId);
    const [lines, operate] = await Promise.all([
      this.prisma.client.f24Line.findMany({
        where: {
          referenceYear: query.year,
          codiceTributo: { in: WITHHOLDING_TRIBUTES },
          f24: { buildingId: query.buildingId },
        },
        include: { f24: { select: { dueDate: true, paidAt: true, state: true } } },
        orderBy: [{ referenceYear: 'asc' }, { referenceMonth: 'asc' }],
      }),
      this.prisma.client.withholdingDebt.aggregate({
        _sum: { amount: true },
        where: { buildingId: query.buildingId, fiscalYear: query.year },
      }),
    ]);
    const righeSt = lines.map(toRigaSt);
    const totalOperate = round2(Number(operate._sum.amount ?? 0));
    const totalVersate = round2(
      righeSt.filter((riga) => riga.state === 'paid').reduce((sum, riga) => sum + riga.amount, 0),
    );
    const saldo = round2(totalOperate - totalVersate);
    return {
      buildingId: query.buildingId,
      year: query.year,
      righeSt,
      totalOperate,
      totalVersate,
      saldo,
      quadrato: Math.abs(saldo) < CENT,
    };
  }

  async getExport(studioId: string, query: Modello770QueryDto): Promise<{ content: string; fileName: string }> {
    const building = await this.resolveBuilding(query.buildingId, studioId);
    const prospetto = await this.getProspetto(studioId, query);
    return {
      content: buildModello770Txt({
        buildingName: building.name,
        buildingCf: building.cf ?? '',
        prospetto,
      }),
      fileName: `modello770-${String(query.year)}.txt`,
    };
  }

  private async resolveBuilding(
    buildingId: string,
    studioId: string,
  ): Promise<{ id: string; name: string; cf: string | null }> {
    const building = await this.prisma.client.building.findUnique({ where: { id: buildingId } });
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('BUILDING_NOT_FOUND');
    }
    return building;
  }
}
