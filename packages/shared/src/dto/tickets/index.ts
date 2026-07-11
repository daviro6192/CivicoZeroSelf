import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import {
  TICKET_CATEGORIES,
  TicketCategory,
  TICKET_STATUSES,
  TicketStatus,
  TICKET_PRIORITIES,
  TicketPriority,
} from '../../types/enums';

// --- Create (from condomino or admin) ---

export class CreateTicketDto {
  @FieldDefine({ description: 'ticket title', minLength: 5, maxLength: 200, example: 'Perdita acqua dal soffitto' })
  title: string;

  @FieldDefine({
    description: 'detailed description',
    minLength: 10,
    maxLength: 2000,
    example: "C'e una perdita nel bagno dal soffitto del 3o piano",
  })
  description: string;

  @FieldDefine({ description: 'ticket category', values: TICKET_CATEGORIES })
  category: TicketCategory;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'priority (set by admin)', values: TICKET_PRIORITIES, required: false })
  priority?: TicketPriority;

  @FieldDefine({
    description: 'target condomino id (required only when admin opens the ticket on behalf of a condomino)',
    format: 'uuid',
    required: false,
  })
  condominoId?: string;
}

// --- Upload ticket attachment ---

export class UploadTicketAttachmentDto {
  @FieldDefine({
    description: 'attachment display name',
    minLength: 2,
    maxLength: 200,
    example: 'perdita-bagno.jpg',
  })
  name: string;

  @FieldDefine({
    description: 'optional notes',
    maxLength: 1000,
    required: false,
  })
  notes?: string;

  @FieldDefine({ description: 'tags for search', type: ['string'], required: false })
  tags?: string[];
}

// --- Message attachment ---

export class TicketMessageAttachmentDto {
  @FieldDefine({ description: 'attachment id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'underlying document id', format: 'uuid' })
  documentId: string;

  @FieldDefine({ description: 'original file name', example: 'perdita-bagno.jpg' })
  name: string;

  @FieldDefine({ description: 'file mime type', example: 'image/jpeg' })
  mimeType: string;

  @FieldDefine({ description: 'file size in bytes', type: 'number', example: 153482 })
  size: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  addedAt: string;
}

// --- Message (defined before TicketResponseDto) ---

export class TicketMessageDto {
  @FieldDefine({ description: 'message id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'ticket id', format: 'uuid' })
  ticketId: string;

  @FieldDefine({ description: 'sender user id', format: 'uuid' })
  senderId: string;

  @FieldDefine({ description: 'sender display name', example: 'Mario Bianchi' })
  senderName: string;

  @FieldDefine({ description: 'message body', example: 'Ho verificato, la perdita viene dal 4o piano' })
  body: string;

  @FieldDefine({ description: 'message timestamp', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'message attachments', type: [TicketMessageAttachmentDto], required: false })
  attachments?: TicketMessageAttachmentDto[];
}

// --- Response ---

export class TicketResponseDto {
  @FieldDefine({ description: 'ticket id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'ticket title', example: 'Perdita acqua dal soffitto' })
  title: string;

  @FieldDefine({ description: 'description', example: "C'e una perdita nel bagno..." })
  description: string;

  @FieldDefine({ description: 'category', values: TICKET_CATEGORIES })
  category: TicketCategory;

  @FieldDefine({ description: 'current status', values: TICKET_STATUSES })
  status: TicketStatus;

  @FieldDefine({ description: 'priority level', values: TICKET_PRIORITIES })
  priority: TicketPriority;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  buildingName: string;

  @FieldDefine({ description: 'condomino (reporter) id', format: 'uuid' })
  condominoId: string;

  @FieldDefine({ description: 'condomino display name', example: 'Mario Bianchi' })
  condominoName: string;

  @FieldDefine({ description: 'assigned staff id', format: 'uuid', required: false })
  assignedTo?: string;

  @FieldDefine({ description: 'assigned staff name', required: false })
  assignedToName?: string;

  @FieldDefine({
    description: 'assigned supplier id (optional, can coexist with assignedTo staff)',
    format: 'uuid',
    required: false,
  })
  assignedSupplierId?: string;

  @FieldDefine({ description: 'assigned supplier name', required: false })
  assignedSupplierName?: string;

  @FieldDefine({ description: 'messages in thread', type: [TicketMessageDto], required: false })
  messages?: TicketMessageDto[];

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'last update date', type: 'date' })
  updatedAt: string;
}

// --- Update (admin/staff) ---

export class UpdateTicketDto {
  @FieldDefine({ description: 'new status', values: TICKET_STATUSES, required: false })
  status?: TicketStatus;

  @FieldDefine({ description: 'new priority', values: TICKET_PRIORITIES, required: false })
  priority?: TicketPriority;

  @FieldDefine({ description: 'assigned staff user id', format: 'uuid', required: false })
  assignedToId?: string;

  @FieldDefine({ description: 'assigned supplier id (set null to clear)', format: 'uuid', required: false })
  assignedSupplierId?: string | null;
}

// --- Create Message ---

export class CreateMessageDto {
  @FieldDefine({
    description: 'message body text',
    minLength: 1,
    maxLength: 5000,
    example: 'Grazie per la segnalazione, invieremo un tecnico',
  })
  body: string;
}

// --- Query ---

export class ListTicketsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by status', values: TICKET_STATUSES, required: false })
  status?: TicketStatus;

  @FieldDefine({ description: 'filter by priority', values: TICKET_PRIORITIES, required: false })
  priority?: TicketPriority;

  @FieldDefine({ description: 'filter by category', values: TICKET_CATEGORIES, required: false })
  category?: TicketCategory;

  @FieldDefine({ description: 'filter by condomino id', format: 'uuid', required: false })
  condominoId?: string;
}
