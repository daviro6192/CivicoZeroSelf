import { FieldDefine } from '../../decorators';
import { ASSEMBLY_ATTACHMENT_KINDS, AssemblyAttachmentKind } from '../../types/enums';

export class AssemblyAttachmentResponseDto {
  @FieldDefine({ description: 'attachment id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'assembly id', format: 'uuid' })
  assemblyId: string;

  @FieldDefine({ description: 'document id', format: 'uuid' })
  documentId: string;

  @FieldDefine({ description: 'document display name', example: 'Verbale firmato.pdf' })
  documentName: string;

  @FieldDefine({ description: 'mime type of the document', example: 'application/pdf' })
  documentMime: string;

  @FieldDefine({ description: 'size in bytes', type: 'number', example: 102400 })
  documentSize: number;

  @FieldDefine({ description: 'attachment kind', values: ASSEMBLY_ATTACHMENT_KINDS })
  kind: AssemblyAttachmentKind;

  @FieldDefine({ description: 'display order', type: 'number', example: 0 })
  order: number;

  @FieldDefine({ description: 'who added it (user full name)', example: 'Mario Rossi' })
  addedByName: string;

  @FieldDefine({ description: 'when added', type: 'date' })
  addedAt: string;
}

export class AttachAssemblyDocumentDto {
  @FieldDefine({ description: 'document id from the building documentale', format: 'uuid' })
  documentId: string;

  @FieldDefine({
    description: 'attachment kind',
    values: ASSEMBLY_ATTACHMENT_KINDS,
    required: false,
    example: 'pre',
  })
  kind?: AssemblyAttachmentKind;

  @FieldDefine({ description: 'display order', type: 'number', required: false, example: 0 })
  order?: number;
}

export class UpdateAssemblyAttachmentDto {
  @FieldDefine({ description: 'attachment kind', values: ASSEMBLY_ATTACHMENT_KINDS, required: false })
  kind?: AssemblyAttachmentKind;

  @FieldDefine({ description: 'display order', type: 'number', required: false })
  order?: number;
}

export class ListAssemblyAttachmentsQueryDto {
  @FieldDefine({ description: 'filter by kind', values: ASSEMBLY_ATTACHMENT_KINDS, required: false })
  kind?: AssemblyAttachmentKind;
}
