import { TicketMessageAttachmentDto, TicketMessageDto, TicketResponseDto } from '@civicozero/shared';

export interface TicketMessageAttachmentRecord {
  id: string;
  documentId: string;
  addedAt: Date;
  document: { name: string; type: string; size: number };
}

export interface TicketMessageRecord {
  id: string;
  ticketId: string;
  senderId: string;
  body: string;
  createdAt: Date;
  sender: { firstName: string; lastName: string };
  attachments?: TicketMessageAttachmentRecord[];
}

export interface TicketRecord {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  buildingId: string;
  condominoId: string;
  assignedToId: string | null;
  assignedSupplierId: string | null;
  createdAt: Date;
  updatedAt: Date;
  building?: { name: string; studioId: string } | null;
  condomino?: { user: { firstName: string; lastName: string } } | null;
  assignedTo?: { firstName: string; lastName: string } | null;
  assignedSupplier?: { company: string } | null;
  messages?: TicketMessageRecord[];
}

const MESSAGE_ATTACHMENT_INCLUDE = {
  attachments: {
    orderBy: { addedAt: 'asc' },
    include: { document: { select: { name: true, type: true, size: true } } },
  },
} as const;

export const TICKET_INCLUDE = {
  building: { select: { name: true, studioId: true } },
  condomino: { include: { user: { select: { firstName: true, lastName: true } } } },
  assignedTo: { select: { firstName: true, lastName: true } },
  assignedSupplier: { select: { company: true } },
} as const;

export const TICKET_MESSAGE_INCLUDE = {
  sender: { select: { firstName: true, lastName: true } },
  ...MESSAGE_ATTACHMENT_INCLUDE,
} as const;

export function mapMessageAttachment(a: TicketMessageAttachmentRecord): TicketMessageAttachmentDto {
  const dto = new TicketMessageAttachmentDto();
  dto.id = a.id;
  dto.documentId = a.documentId;
  dto.name = a.document.name;
  dto.mimeType = a.document.type;
  dto.size = a.document.size;
  dto.addedAt = a.addedAt.toISOString();
  return dto;
}

export function mapMessageToDto(m: TicketMessageRecord): TicketMessageDto {
  const message = new TicketMessageDto();
  message.id = m.id;
  message.ticketId = m.ticketId;
  message.senderId = m.senderId;
  message.senderName = `${m.sender.firstName} ${m.sender.lastName}`;
  message.body = m.body;
  message.createdAt = m.createdAt.toISOString();
  if (m.attachments && m.attachments.length > 0) {
    message.attachments = m.attachments.map(mapMessageAttachment);
  }
  return message;
}

function applyAssignments(dto: TicketResponseDto, t: TicketRecord): void {
  if (t.assignedToId) {
    dto.assignedTo = t.assignedToId;
    dto.assignedToName = t.assignedTo ? `${t.assignedTo.firstName} ${t.assignedTo.lastName}` : '';
  }
  if (t.assignedSupplierId) {
    dto.assignedSupplierId = t.assignedSupplierId;
    dto.assignedSupplierName = t.assignedSupplier?.company ?? '';
  }
}

export function mapToResponse(t: TicketRecord): TicketResponseDto {
  const dto = new TicketResponseDto();
  dto.id = t.id;
  dto.title = t.title;
  dto.description = t.description;
  dto.category = t.category as TicketResponseDto['category'];
  dto.status = t.status as TicketResponseDto['status'];
  dto.priority = t.priority as TicketResponseDto['priority'];
  dto.buildingId = t.buildingId;
  dto.buildingName = t.building?.name ?? '';
  dto.condominoId = t.condominoId;
  dto.condominoName = t.condomino?.user ? `${t.condomino.user.firstName} ${t.condomino.user.lastName}` : '';
  applyAssignments(dto, t);
  if (t.messages) {
    dto.messages = t.messages.map(mapMessageToDto);
  }
  dto.createdAt = t.createdAt.toISOString();
  dto.updatedAt = t.updatedAt.toISOString();
  return dto;
}
