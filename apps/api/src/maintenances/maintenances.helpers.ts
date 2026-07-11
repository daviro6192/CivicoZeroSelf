import { MaintenanceResponseDto, UpdateMaintenanceDto } from '@civicozero/shared';

export interface MaintenanceRecord {
  id: string;
  title: string;
  kind?: string;
  category: string;
  status: string;
  priority: string;
  cost: { toNumber: () => number } | null;
  description: string | null;
  notes: string | null;
  scheduledDate: Date | null;
  startedAt: Date | null;
  completedDate: Date | null;
  buildingId: string;
  supplierId: string | null;
  createdAt: Date;
  building?: { name: string; studioId: string } | null;
  supplier?: { company: string } | null;
}

export const MAINT_INCLUDE = {
  building: { select: { name: true, studioId: true } },
  supplier: { select: { company: true } },
} as const;

export const VALID_TRANSITIONS: Record<string, string[]> = {
  in_attesa: ['programmata', 'in_corso'],
  programmata: ['in_corso', 'in_attesa'],
  in_corso: ['completato', 'programmata'],
  completato: [],
};

const UPDATE_KEYS = [
  'title',
  'supplierId',
  'category',
  'kind',
  'status',
  'priority',
  'cost',
  'description',
  'notes',
] as const;
const DATE_KEYS = ['scheduledDate', 'completedDate'] as const;

function setSupplier(dto: MaintenanceResponseDto, m: MaintenanceRecord): void {
  if (m.supplierId) {
    dto.supplierId = m.supplierId;
    dto.supplierName = m.supplier?.company ?? '';
  }
}

function isoOrUndefined(d: Date | null | undefined): string | undefined {
  return d ? d.toISOString() : undefined;
}

function costToNumber(c: { toNumber: () => number } | null | undefined): number | undefined {
  if (!c) {
    return undefined;
  }
  return typeof c === 'object' && 'toNumber' in c ? c.toNumber() : Number(c);
}

function setOptionalFields(dto: MaintenanceResponseDto, m: MaintenanceRecord): void {
  dto.cost = costToNumber(m.cost);
  dto.description = m.description ?? undefined;
  dto.notes = m.notes ?? undefined;
  dto.scheduledDate = isoOrUndefined(m.scheduledDate);
  dto.startedAt = isoOrUndefined(m.startedAt);
  dto.completedDate = isoOrUndefined(m.completedDate);
}

export function mapToResponse(m: MaintenanceRecord): MaintenanceResponseDto {
  const dto = new MaintenanceResponseDto();
  dto.id = m.id;
  dto.title = m.title;
  dto.buildingId = m.buildingId;
  dto.buildingName = m.building?.name ?? '';
  setSupplier(dto, m);
  dto.category = m.category as MaintenanceResponseDto['category'];
  dto.kind = (m.kind ?? 'intervento') as MaintenanceResponseDto['kind'];
  dto.status = m.status as MaintenanceResponseDto['status'];
  dto.priority = m.priority as MaintenanceResponseDto['priority'];
  setOptionalFields(dto, m);
  dto.createdAt = m.createdAt.toISOString();
  return dto;
}

function applyStatusTimestamps(
  data: Record<string, unknown>,
  dto: UpdateMaintenanceDto,
  existing: { completedDate: Date | null; startedAt: Date | null; scheduledDate: Date | null },
): void {
  if (dto.status === 'programmata' && !dto.scheduledDate && !existing.scheduledDate) {
    data.scheduledDate = new Date();
  }
  if (dto.status === 'in_corso' && !existing.startedAt) {
    data.startedAt = new Date();
  }
  if (dto.status === 'completato' && !dto.completedDate && !existing.completedDate) {
    data.completedDate = new Date();
  }
}

export function buildUpdateData(
  dto: UpdateMaintenanceDto,
  existing: { status: string; completedDate: Date | null; startedAt: Date | null; scheduledDate: Date | null },
): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  for (const key of UPDATE_KEYS) {
    if (dto[key] !== undefined) {
      data[key] = dto[key];
    }
  }
  for (const key of DATE_KEYS) {
    if (dto[key] !== undefined) {
      data[key] = dto[key] ? new Date(dto[key]) : null;
    }
  }
  applyStatusTimestamps(data, dto, existing);
  return data;
}
