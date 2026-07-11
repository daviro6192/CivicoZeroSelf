import { DocumentResponseDto } from '@civicozero/shared';

export interface DocumentRecord {
  id: string;
  name: string;
  category: string;
  type: string;
  size: number;
  buildingId: string | null;
  uploadedById: string;
  condominoId: string | null;
  notes: string | null;
  description: string | null;
  aiSummary: string | null;
  aiSummaryGeneratedAt: Date | null;
  tags: string[];
  aiCategory: string | null;
  aiConfidence: number | null;
  expirationDate: Date | null;
  reminderAdvanceDays: number | null;
  recurrenceMonths: number | null;
  createdAt: Date;
  building?: { name: string; studioId?: string } | null;
  uploadedBy?: { firstName: string; lastName: string; studioId?: string | null } | null;
  condomino?: { user: { firstName: string; lastName: string } } | null;
  invoiceSource?: { id: string } | null;
  balanceSheetSource?: { id: string } | null;
  assemblySource?: { id: string } | null;
}

function applyAiFields(dto: DocumentResponseDto, d: DocumentRecord): void {
  dto.aiCategory = d.aiCategory ?? undefined;
  dto.aiConfidence = d.aiConfidence ?? undefined;
  dto.description = d.description ?? undefined;
  dto.aiSummary = d.aiSummary ?? undefined;
  dto.aiSummaryGeneratedAt = d.aiSummaryGeneratedAt ? d.aiSummaryGeneratedAt.toISOString() : undefined;
}

function applyExpiryFields(dto: DocumentResponseDto, d: DocumentRecord): void {
  dto.expirationDate = d.expirationDate ? d.expirationDate.toISOString() : undefined;
  dto.reminderAdvanceDays = d.reminderAdvanceDays ?? undefined;
  dto.recurrenceMonths = d.recurrenceMonths ?? undefined;
}

function applyCondominoFields(dto: DocumentResponseDto, d: DocumentRecord): void {
  dto.condominoId = d.condominoId ?? undefined;
  if (d.condomino) {
    dto.condominoName = `${d.condomino.user.firstName} ${d.condomino.user.lastName}`.trim();
  }
}

export function mapToResponse(d: DocumentRecord): DocumentResponseDto {
  const dto = new DocumentResponseDto();
  dto.id = d.id;
  dto.name = d.name;
  dto.category = d.category as DocumentResponseDto['category'];
  dto.type = d.type;
  dto.size = d.size;
  dto.buildingId = d.buildingId ?? undefined;
  dto.buildingName = d.building?.name ?? undefined;
  dto.uploadedBy = d.uploadedById;
  dto.uploadedByName = d.uploadedBy ? `${d.uploadedBy.firstName} ${d.uploadedBy.lastName}` : '';
  dto.notes = d.notes ?? undefined;
  dto.tags = d.tags;
  dto.createdAt = d.createdAt.toISOString();
  applyAiFields(dto, d);
  applyExpiryFields(dto, d);
  applyCondominoFields(dto, d);
  applySourceLinks(dto, d);
  return dto;
}

function applySourceLinks(dto: DocumentResponseDto, d: DocumentRecord): void {
  dto.invoiceSourceId = d.invoiceSource?.id ?? null;
  dto.balanceSheetSourceId = d.balanceSheetSource?.id ?? null;
  dto.assemblySourceId = d.assemblySource?.id ?? null;
}
