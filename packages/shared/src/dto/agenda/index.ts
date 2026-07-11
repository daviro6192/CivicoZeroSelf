import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import {
  AGENDA_ITEM_TYPES,
  AgendaItemType,
  AGENDA_ITEM_STATUSES,
  AgendaItemStatus,
  AGENDA_ITEM_PRIORITIES,
  AgendaItemPriority,
} from '../../types/enums';

// --- Response ---

export class AgendaItemResponseDto {
  @FieldDefine({ description: 'agenda item id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'item title', example: 'Rata Q1 2026 in scadenza' })
  title: string;

  @FieldDefine({ description: 'item type (source module)', values: AGENDA_ITEM_TYPES })
  type: AgendaItemType;

  @FieldDefine({ description: 'priority level', values: AGENDA_ITEM_PRIORITIES })
  priority: AgendaItemPriority;

  @FieldDefine({ description: 'due date', type: 'date', example: '2026-03-31' })
  dueDate: string;

  @FieldDefine({ description: 'current status', values: AGENDA_ITEM_STATUSES })
  status: AgendaItemStatus;

  @FieldDefine({ description: 'source module name', example: 'finance' })
  module: string;

  @FieldDefine({ description: 'linked entity id', format: 'uuid', required: false })
  linkedId?: string;

  @FieldDefine({ description: 'building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'building name', required: false, example: 'Condominio Aurora' })
  buildingName?: string;

  @FieldDefine({
    description: 'true when ticket is awaiting admin reply beyond timeout (only for type=ticket)',
    type: 'boolean',
    required: false,
  })
  awaitingAdminResponse?: boolean;
}

// --- Query ---

export class ListAgendaQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by type', values: AGENDA_ITEM_TYPES, required: false })
  type?: AgendaItemType;

  @FieldDefine({ description: 'filter by priority', values: AGENDA_ITEM_PRIORITIES, required: false })
  priority?: AgendaItemPriority;

  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter from date', type: 'date', required: false })
  dateFrom?: string;

  @FieldDefine({ description: 'filter to date', type: 'date', required: false })
  dateTo?: string;
}
