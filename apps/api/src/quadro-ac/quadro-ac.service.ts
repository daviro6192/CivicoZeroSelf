import { Injectable } from '@nestjs/common';
import { QuadroAcQueryDto, QuadroAcResponseDto, QuadroAcBuildingDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

// Quadro AC threshold (art. 7 DPR 605/73): yearly purchases above 258.23 euro.
export const QUADRO_AC_THRESHOLD_EUR = 258.23;

// Utility supplies (energia, gas, acqua) are excluded by law: matched via the
// supplier default expense account. Withholding subjects go to CU/770 instead.
const UTILITY_ACCOUNT_CODES = new Set(['5.01', '5.02', '5.03']);

interface PaidInvoice {
  amount: unknown;
  supplierId: string | null;
  buildingId: string;
  building: { name: string };
  supplier: {
    company: string;
    piva: string;
    codiceFiscale: string | null;
    ritenutaType: number;
    defaultExpenseAccountCode: string | null;
  } | null;
}

interface AcRow {
  supplierId: string;
  supplierName: string;
  supplierPiva?: string;
  supplierCf?: string;
  total: number;
}

interface Accumulator {
  buildingName: string;
  rows: Map<string, AcRow>;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function isReportable(invoice: PaidInvoice): boolean {
  if (!invoice.supplier || !invoice.supplierId) {
    return false;
  }
  if (invoice.supplier.ritenutaType > 0) {
    return false;
  }
  return !UTILITY_ACCOUNT_CODES.has(invoice.supplier.defaultExpenseAccountCode ?? '');
}

@Injectable()
export class QuadroAcService {
  constructor(private readonly prisma: PrismaService) {}

  // Studio-global scan: paid invoices of the calendar year grouped by
  // building and supplier, keeping only totals above the threshold.
  async getReport(studioId: string, query: QuadroAcQueryDto): Promise<QuadroAcResponseDto> {
    const invoices = (await this.prisma.client.invoice.findMany({
      where: {
        status: 'paid',
        isActive: true,
        supplierId: { not: null },
        paidAt: { gte: new Date(Date.UTC(query.year, 0, 1)), lt: new Date(Date.UTC(query.year + 1, 0, 1)) },
        building: { studioId, isActive: true },
      },
      include: {
        supplier: {
          select: {
            company: true,
            piva: true,
            codiceFiscale: true,
            ritenutaType: true,
            defaultExpenseAccountCode: true,
          },
        },
        building: { select: { name: true } },
      },
    })) as PaidInvoice[];

    const buildings = new Map<string, Accumulator>();
    for (const invoice of invoices) {
      if (!isReportable(invoice)) {
        continue;
      }
      const supplier = invoice.supplier as NonNullable<PaidInvoice['supplier']>;
      const accumulator: Accumulator = buildings.get(invoice.buildingId) ?? {
        buildingName: invoice.building.name,
        rows: new Map<string, AcRow>(),
      };
      const supplierId = invoice.supplierId as string;
      const row: AcRow = accumulator.rows.get(supplierId) ?? {
        supplierId,
        supplierName: supplier.company,
        supplierPiva: supplier.piva || undefined,
        supplierCf: supplier.codiceFiscale ?? undefined,
        total: 0,
      };
      row.total = round2(row.total + Number(invoice.amount));
      accumulator.rows.set(supplierId, row);
      buildings.set(invoice.buildingId, accumulator);
    }
    return { year: query.year, threshold: QUADRO_AC_THRESHOLD_EUR, buildings: toBuildingDtos(buildings) };
  }
}

function toBuildingDtos(buildings: Map<string, Accumulator>): QuadroAcBuildingDto[] {
  const result: QuadroAcBuildingDto[] = [];
  for (const [buildingId, accumulator] of buildings) {
    const rows = [...accumulator.rows.values()]
      .filter((row) => row.total > QUADRO_AC_THRESHOLD_EUR)
      .sort((a, b) => b.total - a.total);
    if (rows.length > 0) {
      result.push({ buildingId, buildingName: accumulator.buildingName, rows });
    }
  }
  return result.sort((a, b) => a.buildingName.localeCompare(b.buildingName));
}
