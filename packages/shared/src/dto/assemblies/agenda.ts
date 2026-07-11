import { FieldDefine } from '../../decorators';

export class CreateAgendaItemDto {
  @FieldDefine({
    description: 'agenda item title',
    minLength: 3,
    maxLength: 300,
    example: 'Approvazione rendiconto 2025',
  })
  title: string;

  @FieldDefine({ description: 'description or details', maxLength: 2000, required: false })
  description?: string;

  @FieldDefine({ description: 'display order', type: 'number', min: 1, example: 1 })
  order: number;

  @FieldDefine({ description: 'attached document id', format: 'uuid', required: false })
  documentId?: string;
}

export class UpdateAgendaItemDto {
  @FieldDefine({ description: 'agenda item title', minLength: 3, maxLength: 300, required: false })
  title?: string;

  @FieldDefine({ description: 'description, null to clear', maxLength: 2000, required: false })
  description?: string | null;

  @FieldDefine({ description: 'discussion notes for the minutes, null to clear', maxLength: 5000, required: false })
  discussion?: string | null;

  @FieldDefine({ description: 'display order', type: 'number', min: 1, required: false })
  order?: number;

  @FieldDefine({ description: 'attached document id', format: 'uuid', required: false })
  documentId?: string;
}

export class AgendaItemResponseDto {
  @FieldDefine({ description: 'agenda item id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'assembly id', format: 'uuid' })
  assemblyId: string;

  @FieldDefine({ description: 'title', example: 'Approvazione rendiconto 2025' })
  title: string;

  @FieldDefine({ description: 'description', required: false })
  description?: string;

  @FieldDefine({ description: 'discussion notes for the minutes', required: false })
  discussion?: string;

  @FieldDefine({ description: 'display order', type: 'number', example: 1 })
  order: number;

  @FieldDefine({ description: 'attached document id', format: 'uuid', required: false })
  documentId?: string;

  @FieldDefine({
    description: 'true when the point was added during the live session (not in the convocation agenda)',
    type: 'boolean',
    example: false,
  })
  addedDuringSession: boolean;
}

export class SuggestedAgendaItemDto {
  @FieldDefine({ description: 'suggested agenda title' })
  title: string;

  @FieldDefine({ description: 'suggested description', required: false })
  description?: string;

  @FieldDefine({ description: 'default display order', type: 'number' })
  order: number;
}
