import { F24ResponseDto } from '@civicozero/shared';

export const F24_INCLUDE = {
  lines: true,
  building: { select: { name: true } },
  _count: { select: { withholdingDebts: true } },
} as const;

export interface F24WithRelations {
  id: string;
  buildingId: string;
  dueDate: Date;
  state: string;
  totalAmount: unknown;
  paidAt: Date | null;
  tracciato: string | null;
  pdfDocumentId: string | null;
  createdAt: Date;
  building: { name: string };
  lines: { codiceTributo: string; referenceMonth: number; referenceYear: number; amount: unknown }[];
  _count: { withholdingDebts: number };
}

export function mapF24ToResponse(f24: F24WithRelations): F24ResponseDto {
  return {
    id: f24.id,
    buildingId: f24.buildingId,
    buildingName: f24.building.name,
    dueDate: f24.dueDate.toISOString().slice(0, 10),
    state: f24.state as F24ResponseDto['state'],
    totalAmount: Number(f24.totalAmount),
    paidAt: f24.paidAt ? f24.paidAt.toISOString().slice(0, 10) : undefined,
    pdfDocumentId: f24.pdfDocumentId ?? undefined,
    hasTracciato: Boolean(f24.tracciato),
    debtsCount: f24._count.withholdingDebts,
    lines: f24.lines
      .map((line) => ({
        codiceTributo: line.codiceTributo,
        referenceMonth: line.referenceMonth,
        referenceYear: line.referenceYear,
        amount: Number(line.amount),
      }))
      .sort(
        (a, b) =>
          a.referenceYear - b.referenceYear ||
          a.referenceMonth - b.referenceMonth ||
          a.codiceTributo.localeCompare(b.codiceTributo),
      ),
    createdAt: f24.createdAt.toISOString(),
  };
}
