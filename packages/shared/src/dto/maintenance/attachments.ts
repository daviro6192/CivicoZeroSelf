import { FieldDefine } from '../../decorators';
import { MAINTENANCE_ATTACHMENT_TYPES, MaintenanceAttachmentType } from '../../types/enums';

export class MaintenanceAttachmentResponseDto {
  @FieldDefine({ description: 'attachment id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'maintenance id', format: 'uuid' })
  maintenanceId: string;

  @FieldDefine({ description: 'document id', format: 'uuid' })
  documentId: string;

  @FieldDefine({ description: 'document display name', example: 'Preventivo idraulica.pdf' })
  documentName: string;

  @FieldDefine({ description: 'mime type', example: 'application/pdf' })
  documentMime: string;

  @FieldDefine({ description: 'size in bytes', type: 'number', example: 102400 })
  documentSize: number;

  @FieldDefine({ description: 'attachment type', values: MAINTENANCE_ATTACHMENT_TYPES })
  type: MaintenanceAttachmentType;

  @FieldDefine({ description: 'who added it (user full name)', example: 'Mario Rossi' })
  addedByName: string;

  @FieldDefine({ description: 'when added', type: 'date' })
  addedAt: string;
}

export class AttachMaintenanceDocumentDto {
  @FieldDefine({ description: 'document id from the building documentale', format: 'uuid' })
  documentId: string;

  @FieldDefine({ description: 'attachment type', values: MAINTENANCE_ATTACHMENT_TYPES, required: false })
  type?: MaintenanceAttachmentType;
}

export class UpdateMaintenanceAttachmentDto {
  @FieldDefine({ description: 'attachment type', values: MAINTENANCE_ATTACHMENT_TYPES, required: false })
  type?: MaintenanceAttachmentType;
}
