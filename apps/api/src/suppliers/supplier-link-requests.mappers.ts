import { SupplierLinkRequestResponseDto } from '@civicozero/shared';

export interface LinkRequestRecord {
  id: string;
  fromStudioId: string;
  company: string;
  contact: string;
  email: string;
  phone: string;
  piva: string;
  category: string;
  status: string;
  requestedAt: Date;
  expiresAt: Date;
  respondedAt: Date | null;
  fromStudio?: { name: string } | null;
}

export function mapLinkRequest(r: LinkRequestRecord): SupplierLinkRequestResponseDto {
  const dto = new SupplierLinkRequestResponseDto();
  dto.id = r.id;
  dto.fromStudioId = r.fromStudioId;
  dto.fromStudioName = r.fromStudio?.name ?? '';
  dto.company = r.company;
  dto.contact = r.contact;
  dto.email = r.email;
  dto.phone = r.phone;
  dto.piva = r.piva;
  dto.category = r.category as SupplierLinkRequestResponseDto['category'];
  dto.status = r.status as SupplierLinkRequestResponseDto['status'];
  dto.requestedAt = r.requestedAt.toISOString();
  dto.expiresAt = r.expiresAt.toISOString();
  dto.respondedAt = r.respondedAt ? r.respondedAt.toISOString() : undefined;
  return dto;
}
