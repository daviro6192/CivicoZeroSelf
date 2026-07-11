import { Injectable, NotFoundException } from '@nestjs/common';
import { GenerateCuDto, CuQueryDto, CuCertificationDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { buildCuTracciato } from './cu.export';
import { CuPdfData } from '../pdf-react/cu-pdf';

const CU_INCLUDE = {
  supplier: { select: { company: true, piva: true, codiceFiscale: true, email: true } },
} as const;

interface CuWithSupplier {
  id: string;
  supplierId: string;
  year: number;
  grossAmount: unknown;
  withholdingAmount: unknown;
  sentAt: Date | null;
  sentTo: string | null;
  supplier: { company: string; piva: string; codiceFiscale: string | null; email: string };
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function mapCu(cu: CuWithSupplier): CuCertificationDto {
  return {
    id: cu.id,
    supplierId: cu.supplierId,
    supplierName: cu.supplier.company,
    supplierPiva: cu.supplier.piva || undefined,
    supplierCf: cu.supplier.codiceFiscale ?? undefined,
    supplierEmail: cu.supplier.email || undefined,
    year: cu.year,
    grossAmount: Number(cu.grossAmount),
    withholdingAmount: Number(cu.withholdingAmount),
    sentAt: cu.sentAt ? cu.sentAt.toISOString() : undefined,
    sentTo: cu.sentTo ?? undefined,
  };
}

@Injectable()
export class CuService {
  constructor(private readonly prisma: PrismaService) {}

  // Aggregates the withholdings of the fiscal year per supplier (gross paid
  // and withheld) and upserts one certification per percipiente.
  async generate(studioId: string, dto: GenerateCuDto): Promise<CuCertificationDto[]> {
    await this.resolveBuilding(dto.buildingId, studioId);
    const debts = await this.prisma.client.withholdingDebt.findMany({
      where: { buildingId: dto.buildingId, fiscalYear: dto.year, supplierId: { not: null } },
      include: { invoice: { select: { imponibile: true, amount: true, iva: true } } },
    });
    const totals = new Map<string, { gross: number; withholding: number }>();
    for (const debt of debts) {
      const supplierId = debt.supplierId as string;
      const gross =
        Number(debt.invoice.imponibile ?? 0) || round2(Number(debt.invoice.amount) - Number(debt.invoice.iva ?? 0));
      const entry = totals.get(supplierId) ?? { gross: 0, withholding: 0 };
      entry.gross = round2(entry.gross + gross);
      entry.withholding = round2(entry.withholding + Number(debt.amount));
      totals.set(supplierId, entry);
    }
    for (const supplierId of await this.activeZeroSuppliers(dto.buildingId, totals)) {
      totals.set(supplierId, { gross: 0, withholding: 0 });
    }
    await this.persist(dto, totals);
    return this.list(studioId, { buildingId: dto.buildingId, year: dto.year });
  }

  // Zero certifications: suppliers of the building subject to withholding
  // (ritenutaType > 0) without any withholding in the year.
  private async activeZeroSuppliers(buildingId: string, totals: Map<string, unknown>): Promise<string[]> {
    const suppliers = await this.prisma.client.supplier.findMany({
      where: { isActive: true, ritenutaType: { gt: 0 }, buildings: { some: { id: buildingId } } },
      select: { id: true },
    });
    return suppliers.map((supplier) => supplier.id).filter((id) => !totals.has(id));
  }

  private async persist(
    dto: GenerateCuDto,
    totals: Map<string, { gross: number; withholding: number }>,
  ): Promise<void> {
    await this.prisma.client.$transaction(async (tx) => {
      await tx.cuCertification.deleteMany({
        where: { buildingId: dto.buildingId, year: dto.year, supplierId: { notIn: [...totals.keys()] } },
      });
      for (const [supplierId, entry] of totals) {
        await tx.cuCertification.upsert({
          where: { buildingId_supplierId_year: { buildingId: dto.buildingId, supplierId, year: dto.year } },
          create: {
            buildingId: dto.buildingId,
            supplierId,
            year: dto.year,
            grossAmount: entry.gross,
            withholdingAmount: entry.withholding,
          },
          update: { grossAmount: entry.gross, withholdingAmount: entry.withholding },
        });
      }
    });
  }

  async list(studioId: string, query: CuQueryDto): Promise<CuCertificationDto[]> {
    await this.resolveBuilding(query.buildingId, studioId);
    const rows = await this.prisma.client.cuCertification.findMany({
      where: { buildingId: query.buildingId, year: query.year },
      include: CU_INCLUDE,
    });
    return rows.map(mapCu).sort((a, b) => a.supplierName.localeCompare(b.supplierName));
  }

  async getExport(studioId: string, query: CuQueryDto): Promise<{ content: string; fileName: string }> {
    const building = await this.resolveBuilding(query.buildingId, studioId);
    const rows = await this.list(studioId, query);
    const content = buildCuTracciato({
      buildingName: building.name,
      buildingCf: building.cf ?? '',
      year: query.year,
      records: rows.map((row) => ({
        supplierName: row.supplierName,
        supplierCf: row.supplierCf ?? '',
        supplierPiva: row.supplierPiva ?? '',
        grossAmount: row.grossAmount,
        withholdingAmount: row.withholdingAmount,
      })),
    });
    return { content, fileName: `cu-${String(query.year)}.cu` };
  }

  async getPdfData(id: string, studioId: string): Promise<{ data: CuPdfData; studioName: string }> {
    const cu = await this.prisma.client.cuCertification.findUnique({
      where: { id },
      include: {
        ...CU_INCLUDE,
        building: { select: { name: true, cf: true, studioId: true, studio: { select: { name: true } } } },
      },
    });
    if (!cu || cu.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return {
      data: {
        year: cu.year,
        buildingName: cu.building.name,
        buildingCf: cu.building.cf ?? '',
        supplierName: cu.supplier.company,
        supplierCf: cu.supplier.codiceFiscale ?? '',
        supplierPiva: cu.supplier.piva,
        grossAmount: Number(cu.grossAmount),
        withholdingAmount: Number(cu.withholdingAmount),
      },
      studioName: cu.building.studio.name,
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
