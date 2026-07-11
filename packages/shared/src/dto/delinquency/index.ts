import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { DELINQUENCY_STATUSES, DelinquencyStatus } from '../../types/enums';

// --- Response ---

export class DelinquencyResponseDto {
  @FieldDefine({ description: 'delinquency record id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'condomino id', format: 'uuid' })
  condominoId: string;

  @FieldDefine({ description: 'condomino display name', example: 'Mario Bianchi' })
  condominoName: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  buildingName: string;

  @FieldDefine({ description: 'total amount owed', type: 'float', example: 1350.0 })
  totalOwed: number;

  @FieldDefine({ description: 'months overdue', type: 'number', example: 3 })
  monthsOverdue: number;

  @FieldDefine({ description: 'delinquency severity status', values: DELINQUENCY_STATUSES })
  status: DelinquencyStatus;

  @FieldDefine({ description: 'date of last payment', type: 'date', required: false })
  lastPaymentDate?: string;

  @FieldDefine({ description: 'number of reminders sent', type: 'number', example: 2 })
  notificationsSent: number;

  @FieldDefine({ description: 'date of last reminder', type: 'date', required: false })
  lastNotificationDate?: string;

  @FieldDefine({ description: 'unpaid rates count', type: 'number', example: 3 })
  unpaidRatesCount: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Summary (per building) ---

export class DelinquencySummaryDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  buildingName: string;

  @FieldDefine({ description: 'total delinquency amount', type: 'float', example: 4200.0 })
  totalAmount: number;

  @FieldDefine({ description: 'number of delinquent condomini', type: 'number', example: 5 })
  delinquentCount: number;

  @FieldDefine({ description: 'number in critical status', type: 'number', example: 1 })
  criticalCount: number;
}

// --- Query ---

export class ListDelinquenciesQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by status', values: DELINQUENCY_STATUSES, required: false })
  status?: DelinquencyStatus;
}
