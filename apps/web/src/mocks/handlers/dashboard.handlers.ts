import { http, HttpResponse, delay } from 'msw';
import type { HttpHandler } from 'msw';
import { buildings } from '../data/buildings';
import { transactions, rates, balanceHistory, expenseCategories } from '../data/finance';
import { delinquencyGlobalSummary } from '../data/delinquency';
import { tickets } from '../data/tickets';
import { maintenances } from '../data/maintenance';
import { notifications } from '../data/notifications';

const BASE = '/api/v1';

export const dashboardHandlers: HttpHandler[] = [
  // GET /dashboard
  http.get(`${BASE}/dashboard`, async () => {
    await delay(200);
    const totalBalance = buildings.reduce((s, b) => s + b.balance, 0);
    const totalReserve = buildings.reduce((s, b) => s + b.reserveFund, 0);
    const paidRates = rates.filter((r) => r.status === 'paid');
    const unpaidRates = rates.filter((r) => r.status !== 'paid');
    const recentTransactions = [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    const openTickets = tickets.filter((t) => t.status !== 'risolto');
    const activeMaintenances = maintenances.filter((m) => m.status !== 'completato');
    const unreadNotifications = notifications.filter((n) => !n.read);

    return HttpResponse.json({
      buildings: {
        total: buildings.length,
        totalBalance,
        totalReserve,
      },
      finance: {
        totalIncome: paidRates.reduce((s, r) => s + r.paidAmount, 0),
        totalExpenses: transactions.filter((t) => t.type === 'uscita').reduce((s, t) => s + Math.abs(t.amount), 0),
        paidRatesCount: paidRates.length,
        unpaidRatesCount: unpaidRates.length,
        recentTransactions,
        balanceHistory,
        expenseCategories,
      },
      delinquency: delinquencyGlobalSummary,
      tickets: {
        total: tickets.length,
        open: openTickets.length,
        recentTickets: openTickets.slice(0, 3),
      },
      maintenance: {
        total: maintenances.length,
        active: activeMaintenances.length,
        recentMaintenances: activeMaintenances.slice(0, 3),
      },
      notifications: {
        unreadCount: unreadNotifications.length,
        recent: notifications.slice(0, 5),
      },
    });
  }),
];
