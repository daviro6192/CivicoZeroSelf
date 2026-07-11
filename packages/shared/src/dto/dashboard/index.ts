import { FieldDefine } from '../../decorators';

// --- Monthly Balance (defined before StudioDashboardDto) ---

export class MonthlyBalanceDto {
  @FieldDefine({ description: 'month label', example: '2026-03' })
  month: string;

  @FieldDefine({ description: 'balance at end of month', type: 'float', example: 82000.0 })
  balance: number;
}

// --- Monthly Delinquency (used by StudioDashboardDto) ---

export class MonthlyDelinquencyDto {
  @FieldDefine({ description: 'month label', example: '2026-03' })
  month: string;

  @FieldDefine({ description: 'delinquency total at end of month', type: 'float', example: 1250.0 })
  amount: number;
}

// --- Studio Dashboard (admin overview) ---

export class StudioDashboardDto {
  @FieldDefine({ description: 'total buildings managed', type: 'number', example: 8 })
  buildingsCount: number;

  @FieldDefine({ description: 'total condomini across all buildings', type: 'number', example: 120 })
  condominiCount: number;

  @FieldDefine({ description: 'open tickets count', type: 'number', example: 5 })
  openTickets: number;

  @FieldDefine({ description: 'open tickets delta vs yesterday', type: 'number', required: false, example: 2 })
  openTicketsDeltaYesterday?: number;

  @FieldDefine({ description: 'titles of tickets opened today', required: false })
  recentTicketTitles?: string[];

  @FieldDefine({ description: 'total delinquency amount', type: 'float', example: 4200.0 })
  totalDelinquency: number;

  @FieldDefine({ description: 'total cash balance across buildings', type: 'float', example: 85000.0 })
  totalBalance: number;

  @FieldDefine({ description: 'monthly balance trend (last 6 months)', type: [MonthlyBalanceDto], required: false })
  balanceTrend?: MonthlyBalanceDto[];

  @FieldDefine({
    description: 'monthly delinquency trend (last 7 months)',
    type: [MonthlyDelinquencyDto],
    required: false,
  })
  delinquencyTrend?: MonthlyDelinquencyDto[];

  @FieldDefine({ description: 'recent tickets', required: false })
  recentTickets?: Record<string, unknown>[];

  @FieldDefine({ description: 'upcoming assemblies', required: false })
  upcomingAssemblies?: Record<string, unknown>[];
}

// --- Building Dashboard (per-building overview) ---

export class BuildingDashboardDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'number of units', type: 'number', example: 20 })
  unitsCount: number;

  @FieldDefine({ description: 'number of condomini', type: 'number', example: 18 })
  condominiCount: number;

  @FieldDefine({ description: 'current cash balance', type: 'float', example: 15420.5 })
  balance: number;

  @FieldDefine({ description: 'total delinquency for this building', type: 'float', example: 2350.0 })
  delinquencyTotal: number;

  @FieldDefine({ description: 'open tickets', type: 'number', example: 3 })
  openTickets: number;

  @FieldDefine({ description: 'active maintenances', type: 'number', example: 1 })
  activeMaintenances: number;

  @FieldDefine({ description: 'next assembly date', type: 'date', required: false })
  nextAssemblyDate?: string;

  @FieldDefine({ description: 'next assembly title', required: false })
  nextAssemblyTitle?: string;
}
