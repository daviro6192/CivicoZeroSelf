import { Prisma } from '@prisma/client';
import {
  SupplierResponseDto,
  SupplierPublicDto,
  MaintenanceResponseDto,
  TransactionResponseDto,
  RegimeFiscale,
} from '@civicozero/shared';

export type SupplierRecord = Prisma.SupplierGetPayload<Record<string, never>> & {
  buildings?: { id: string; name: string }[];
};

function toOptionalNumber(value: unknown): number | undefined {
  return value ? Number(value) : undefined;
}

function toOptionalString(value: string | null | undefined): string | undefined {
  return value ?? undefined;
}

export function mapToResponse(supplier: SupplierRecord, completedJobsOverride?: number): SupplierResponseDto {
  const dto = new SupplierResponseDto();
  dto.id = supplier.id;
  dto.company = supplier.company;
  dto.contact = supplier.contact;
  dto.email = supplier.email;
  dto.phone = supplier.phone;
  dto.piva = supplier.piva;
  dto.iban = toOptionalString(supplier.iban);
  dto.address = toOptionalString(supplier.address);
  dto.category = supplier.category;
  dto.rating = toOptionalNumber(supplier.rating);
  dto.ratingsCount = supplier.ratingsCount;
  dto.jobsCompleted = completedJobsOverride ?? supplier.jobsCompleted;
  dto.codiceFiscale = toOptionalString(supplier.codiceFiscale);
  dto.regimeFiscale = toOptionalString(supplier.regimeFiscale) as RegimeFiscale | undefined;
  dto.ritenutaType = supplier.ritenutaType;
  dto.codiceDestinatario = toOptionalString(supplier.codiceDestinatario);
  dto.pec = toOptionalString(supplier.pec);
  dto.defaultExpenseAccountCode = toOptionalString(supplier.defaultExpenseAccountCode);
  dto.studioId = supplier.studioId;
  dto.createdAt = supplier.createdAt.toISOString();
  if (supplier.buildings) {
    dto.buildings = supplier.buildings.map((b) => ({ id: b.id, name: b.name }));
  }
  return dto;
}

export function mapToPublic(supplier: SupplierRecord): SupplierPublicDto {
  const dto = new SupplierPublicDto();
  dto.id = supplier.id;
  dto.company = supplier.company;
  dto.contact = supplier.contact;
  dto.email = supplier.email;
  dto.phone = supplier.phone;
  dto.piva = supplier.piva;
  dto.category = supplier.category;
  dto.rating = toOptionalNumber(supplier.rating);
  dto.ratingsCount = supplier.ratingsCount;
  return dto;
}

type MaintenanceWithRelations = Prisma.MaintenanceGetPayload<{
  include: { building: { select: { id: true; name: true } }; supplier: { select: { id: true; company: true } } };
}>;

function toOptionalDate(value: Date | null | undefined): string | undefined {
  return value ? value.toISOString().split('T')[0] : undefined;
}

export function mapMaintenance(m: MaintenanceWithRelations): MaintenanceResponseDto {
  const dto = new MaintenanceResponseDto();
  dto.id = m.id;
  dto.title = m.title;
  dto.buildingId = m.buildingId;
  dto.buildingName = m.building.name;
  dto.supplierId = toOptionalString(m.supplierId);
  dto.supplierName = m.supplier?.company ?? undefined;
  dto.category = m.category;
  dto.status = m.status;
  dto.priority = m.priority;
  dto.cost = toOptionalNumber(m.cost);
  dto.description = toOptionalString(m.description);
  dto.notes = toOptionalString(m.notes);
  dto.scheduledDate = toOptionalDate(m.scheduledDate);
  dto.completedDate = toOptionalDate(m.completedDate);
  dto.createdAt = m.createdAt.toISOString();
  return dto;
}

type TransactionWithRelations = Prisma.TransactionGetPayload<{
  include: { building: { select: { id: true; name: true } }; supplier: { select: { id: true; company: true } } };
}>;

export function mapTransaction(t: TransactionWithRelations): TransactionResponseDto {
  const dto = new TransactionResponseDto();
  dto.id = t.id;
  dto.date = t.date.toISOString().split('T')[0] ?? '';
  dto.description = t.description;
  dto.amount = Number(t.amount);
  dto.type = t.type;
  dto.category = t.category;
  dto.source = t.source;
  dto.buildingId = t.buildingId;
  dto.buildingName = t.building.name;
  dto.supplierId = toOptionalString(t.supplierId);
  dto.supplierName = t.supplier?.company ?? undefined;
  dto.condominoId = toOptionalString(t.condominoId);
  dto.maintenanceId = toOptionalString(t.maintenanceId);
  dto.rateId = toOptionalString(t.rateId);
  dto.netAmount = toOptionalNumber(t.netAmount);
  dto.vatRate = toOptionalNumber(t.vatRate);
  dto.vatAmount = toOptionalNumber(t.vatAmount);
  dto.createdAt = t.createdAt.toISOString();
  return dto;
}
