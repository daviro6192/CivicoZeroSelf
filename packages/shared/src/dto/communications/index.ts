import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { COMMUNICATION_STATUSES, CommunicationStatus, RECIPIENT_STATUSES, RecipientStatus } from '../../types/enums';

// --- Create ---

export class CreateCommunicationDto {
  @FieldDefine({ description: 'email subject', minLength: 3, maxLength: 200, example: 'Avviso lavori straordinari' })
  subject: string;

  @FieldDefine({
    description: 'email body (html)',
    minLength: 10,
    example: '<p>Gentili condomini, vi informiamo che...</p>',
  })
  body: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'recipient condomino ids', type: ['string'], required: false })
  recipientIds?: string[];

  @FieldDefine({
    description: 'send to all condomini of the building',
    type: 'boolean',
    required: false,
    example: true,
  })
  sendToAll?: boolean;

  @FieldDefine({ description: 'attachment document ids', type: ['string'], required: false })
  attachmentIds?: string[];
}

// --- Update (only in draft status) ---

export class UpdateCommunicationDto {
  @FieldDefine({ description: 'email subject', required: false })
  subject?: string;

  @FieldDefine({ description: 'email body (html)', required: false })
  body?: string;

  @FieldDefine({ description: 'recipient condomino ids', type: ['string'], required: false })
  recipientIds?: string[];

  @FieldDefine({ description: 'send to all condomini', type: 'boolean', required: false })
  sendToAll?: boolean;

  @FieldDefine({ description: 'attachment document ids', type: ['string'], required: false })
  attachmentIds?: string[];
}

// --- Recipient (defined before CommunicationResponseDto) ---

export class CommunicationRecipientDto {
  @FieldDefine({ description: 'condomino id', format: 'uuid' })
  condominoId: string;

  @FieldDefine({ description: 'condomino name', example: 'Mario Bianchi' })
  condominoName: string;

  @FieldDefine({ description: 'delivery status', values: RECIPIENT_STATUSES })
  status: RecipientStatus;
}

// --- Response ---

export class CommunicationResponseDto {
  @FieldDefine({ description: 'communication id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'subject', example: 'Avviso lavori straordinari' })
  subject: string;

  @FieldDefine({ description: 'body html' })
  body: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  buildingName: string;

  @FieldDefine({ description: 'current status', values: COMMUNICATION_STATUSES })
  status: CommunicationStatus;

  @FieldDefine({ description: 'total recipient count', type: 'number', example: 23 })
  recipientCount: number;

  @FieldDefine({ description: 'recipients with delivery status', type: [CommunicationRecipientDto], required: false })
  recipients?: CommunicationRecipientDto[];

  @FieldDefine({ description: 'attachment document ids', type: ['string'], required: false })
  attachmentIds?: string[];

  @FieldDefine({ description: 'sent date', type: 'date', required: false })
  sentDate?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Query ---

export class ListCommunicationsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by status', values: COMMUNICATION_STATUSES, required: false })
  status?: CommunicationStatus;
}

// --- Message ---

export class CommunicationMessageDto {
  @FieldDefine({ description: 'message id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'communication id', format: 'uuid' })
  communicationId: string;

  @FieldDefine({ description: 'author user id', format: 'uuid' })
  senderId: string;

  @FieldDefine({ description: 'author display name', example: 'Mario Bianchi' })
  senderName: string;

  @FieldDefine({ description: 'author role (admin, staff, condomino)' })
  senderRole: string;

  @FieldDefine({ description: 'message body' })
  body: string;

  @FieldDefine({ description: 'attachment document ids', type: ['string'], required: false })
  attachmentIds?: string[];

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

export class CreateCommunicationMessageDto {
  @FieldDefine({ description: 'message body', minLength: 1, maxLength: 5000 })
  body: string;

  @FieldDefine({ description: 'optional attachment document ids', type: ['string'], required: false })
  attachmentIds?: string[];
}
