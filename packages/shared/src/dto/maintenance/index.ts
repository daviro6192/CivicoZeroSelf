import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import {
  MAINTENANCE_STATUSES,
  MaintenanceStatus,
  MAINTENANCE_PRIORITIES,
  MaintenancePriority,
  MAINTENANCE_CATEGORIES,
  MaintenanceCategory,
  MAINTENANCE_KINDS,
  MaintenanceKind,
} from '../../types/enums';

// --- Create ---

export class CreateMaintenanceDto {
  @FieldDefine({ description: 'maintenance title', minLength: 5, maxLength: 200, example: 'Riparazione ascensore' })
  title: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'assigned supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'maintenance category', values: MAINTENANCE_CATEGORIES })
  category: MaintenanceCategory;

  @FieldDefine({
    description: 'kind: intervento (one-shot maintenance) or fornitura (recurring supply contract)',
    values: MAINTENANCE_KINDS,
    required: false,
  })
  kind?: MaintenanceKind;

  @FieldDefine({
    description: 'priority level (ignored for fornitura)',
    values: MAINTENANCE_PRIORITIES,
    required: false,
  })
  priority?: MaintenancePriority;

  @FieldDefine({ description: 'estimated cost', type: 'float', min: 0, required: false, example: 1500.0 })
  cost?: number;

  @FieldDefine({ description: 'detailed description', maxLength: 2000, required: false })
  description?: string;

  @FieldDefine({ description: 'additional notes', maxLength: 1000, required: false })
  notes?: string;

  @FieldDefine({ description: 'scheduled date', type: 'date', required: false, example: '2026-04-10' })
  scheduledDate?: string;
}

// --- Update ---

export class UpdateMaintenanceDto {
  @FieldDefine({ description: 'maintenance title', minLength: 5, maxLength: 200, required: false })
  title?: string;

  @FieldDefine({ description: 'assigned supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'category', values: MAINTENANCE_CATEGORIES, required: false })
  category?: MaintenanceCategory;

  @FieldDefine({ description: 'kind', values: MAINTENANCE_KINDS, required: false })
  kind?: MaintenanceKind;

  @FieldDefine({ description: 'current status', values: MAINTENANCE_STATUSES, required: false })
  status?: MaintenanceStatus;

  @FieldDefine({ description: 'priority', values: MAINTENANCE_PRIORITIES, required: false })
  priority?: MaintenancePriority;

  @FieldDefine({ description: 'estimated or final cost', type: 'float', required: false })
  cost?: number;

  @FieldDefine({ description: 'description', required: false })
  description?: string;

  @FieldDefine({ description: 'notes', required: false })
  notes?: string;

  @FieldDefine({ description: 'scheduled date', type: 'date', required: false })
  scheduledDate?: string;

  @FieldDefine({ description: 'completion date', type: 'date', required: false })
  completedDate?: string;
}

// --- Response ---

export class MaintenanceResponseDto {
  @FieldDefine({ description: 'maintenance id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'title', example: 'Riparazione ascensore' })
  title: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  buildingName: string;

  @FieldDefine({ description: 'supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'supplier name', required: false, example: 'Ascensori Milano Srl' })
  supplierName?: string;

  @FieldDefine({ description: 'category', values: MAINTENANCE_CATEGORIES })
  category: MaintenanceCategory;

  @FieldDefine({ description: 'kind', values: MAINTENANCE_KINDS })
  kind: MaintenanceKind;

  @FieldDefine({ description: 'current status', values: MAINTENANCE_STATUSES })
  status: MaintenanceStatus;

  @FieldDefine({ description: 'priority', values: MAINTENANCE_PRIORITIES })
  priority: MaintenancePriority;

  @FieldDefine({ description: 'cost', type: 'float', required: false, example: 1500.0 })
  cost?: number;

  @FieldDefine({ description: 'description', required: false })
  description?: string;

  @FieldDefine({ description: 'notes', required: false })
  notes?: string;

  @FieldDefine({ description: 'scheduled date', type: 'date', required: false })
  scheduledDate?: string;

  @FieldDefine({
    description: 'date when work started (status transitioned to in_corso)',
    type: 'date',
    required: false,
  })
  startedAt?: string;

  @FieldDefine({ description: 'completion date', type: 'date', required: false })
  completedDate?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Bulk Create ---

export class BulkCreateMaintenanceItemDto {
  @FieldDefine({ description: 'maintenance title', minLength: 5, maxLength: 200, example: 'Riparazione ascensore' })
  title: string;

  @FieldDefine({ description: 'assigned supplier id (must belong to the studio)', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'category', values: MAINTENANCE_CATEGORIES })
  category: MaintenanceCategory;

  @FieldDefine({ description: 'priority', values: MAINTENANCE_PRIORITIES, required: false })
  priority?: MaintenancePriority;

  @FieldDefine({ description: 'estimated cost', type: 'float', min: 0, required: false })
  cost?: number;

  @FieldDefine({ description: 'description', maxLength: 2000, required: false })
  description?: string;

  @FieldDefine({ description: 'notes', maxLength: 1000, required: false })
  notes?: string;

  @FieldDefine({ description: 'scheduled date', type: 'date', required: false, example: '2026-04-10' })
  scheduledDate?: string;
}

export class BulkCreateMaintenanceDto {
  @FieldDefine({ description: 'building id common to all items', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'maintenance items to create', type: [BulkCreateMaintenanceItemDto] })
  items: BulkCreateMaintenanceItemDto[];
}

export class BulkCreateMaintenanceErrorDto {
  @FieldDefine({ description: 'zero-based row index', type: 'number', example: 2 })
  rowIndex: number;

  @FieldDefine({ description: 'human-readable error message' })
  message: string;
}

export class BulkCreateMaintenanceResponseDto {
  @FieldDefine({ description: 'rows successfully created', type: 'number' })
  created: number;

  @FieldDefine({ description: 'errors per row, if any', type: [BulkCreateMaintenanceErrorDto] })
  errors: BulkCreateMaintenanceErrorDto[];
}

// --- Query ---

export class ListMaintenancesQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by status', values: MAINTENANCE_STATUSES, required: false })
  status?: MaintenanceStatus;

  @FieldDefine({ description: 'filter by priority', values: MAINTENANCE_PRIORITIES, required: false })
  priority?: MaintenancePriority;

  @FieldDefine({ description: 'filter by category', values: MAINTENANCE_CATEGORIES, required: false })
  category?: MaintenanceCategory;

  @FieldDefine({ description: 'filter by supplier id', format: 'uuid', required: false })
  supplierId?: string;

  @FieldDefine({ description: 'filter by kind (intervento or fornitura)', values: MAINTENANCE_KINDS, required: false })
  kind?: MaintenanceKind;
}
