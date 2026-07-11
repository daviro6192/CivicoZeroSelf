import type { AnnualReportResponseDto } from '@civicozero/shared/dto/finance';

export const annualReports: AnnualReportResponseDto[] = [
  {
    id: 'ar1',
    buildingId: 'b1',
    year: 2025,
    status: 'approved',
    totalIncome: 52400.0,
    totalExpenses: 48200.0,
    balance: 4200.0,
    explanatoryNotes:
      'Esercizio regolare, spese in linea con il preventivo. Incremento delle spese di manutenzione ascensore rispetto al 2024.',
    assemblyId: 'a1',
    expensesByCategory: [
      { category: 'Pulizie', amount: 5760 },
      { category: 'Manutenzione', amount: 12400 },
      { category: 'Utenze', amount: 8640 },
      { category: 'Assicurazione', amount: 2400 },
      { category: 'Ascensore', amount: 7200 },
      { category: 'Giardinaggio', amount: 2800 },
      { category: 'Compenso Amministratore', amount: 6000 },
      { category: 'Spese Bancarie', amount: 150 },
      { category: 'Altro', amount: 2850 },
    ],
    createdAt: '2026-01-15T09:00:00Z',
  },
  {
    id: 'ar2',
    buildingId: 'b2',
    year: 2025,
    status: 'draft',
    totalIncome: 38600.0,
    totalExpenses: 36100.0,
    balance: 2500.0,
    explanatoryNotes: 'Bozza in fase di revisione. Attesa fattura finale fornitore giardinaggio.',
    expensesByCategory: [
      { category: 'Pulizie', amount: 4200 },
      { category: 'Manutenzione', amount: 9800 },
      { category: 'Utenze', amount: 6400 },
      { category: 'Assicurazione', amount: 1800 },
      { category: 'Giardinaggio', amount: 5600 },
      { category: 'Compenso Amministratore', amount: 6000 },
      { category: 'Spese Bancarie', amount: 120 },
      { category: 'Altro', amount: 2180 },
    ],
    createdAt: '2026-03-01T11:00:00Z',
  },
];
