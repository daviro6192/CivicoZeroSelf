import type { DelinquencyResponseDto, DelinquencySummaryDto } from '@civicozero/shared/dto/delinquency';

export const delinquencies: DelinquencyResponseDto[] = [
  {
    id: 'd1',
    condominoId: '23',
    condominoName: 'Lucia Romano',
    buildingId: 'b1',
    buildingName: 'Condominio Via Roma 15',
    totalOwed: 1560.0,
    monthsOverdue: 2,
    status: 'delinquent',
    lastPaymentDate: '2025-12-15',
    notificationsSent: 2,
    lastNotificationDate: '2026-03-10',
    unpaidRatesCount: 1,
    createdAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'd2',
    condominoId: '24',
    condominoName: 'Giovanni Conti',
    buildingId: 'b2',
    buildingName: 'Residenza Parco Verde',
    totalOwed: 3720.0,
    monthsOverdue: 6,
    status: 'critical',
    lastPaymentDate: '2025-09-20',
    notificationsSent: 4,
    lastNotificationDate: '2026-03-01',
    unpaidRatesCount: 3,
    createdAt: '2025-10-01T09:00:00Z',
  },
  {
    id: 'd3',
    condominoId: '27',
    condominoName: 'Paola Greco',
    buildingId: 'b3',
    buildingName: 'Palazzo Vittoria',
    totalOwed: 420.0,
    monthsOverdue: 1,
    status: 'due_soon',
    lastPaymentDate: '2026-02-01',
    notificationsSent: 0,
    unpaidRatesCount: 1,
    createdAt: '2026-03-01T09:00:00Z',
  },
];

export const delinquencySummaries: DelinquencySummaryDto[] = [
  {
    buildingId: 'b1',
    buildingName: 'Condominio Via Roma 15',
    totalAmount: 3200.0,
    delinquentCount: 2,
    criticalCount: 0,
  },
  {
    buildingId: 'b2',
    buildingName: 'Residenza Parco Verde',
    totalAmount: 8500.0,
    delinquentCount: 3,
    criticalCount: 1,
  },
  { buildingId: 'b4', buildingName: 'Condominio Aurora', totalAmount: 1800.0, delinquentCount: 1, criticalCount: 0 },
];

export const delinquencyGlobalSummary = {
  totalAmount: 13520.0,
  totalMorosi: 5,
  criticalCount: 1,
};
