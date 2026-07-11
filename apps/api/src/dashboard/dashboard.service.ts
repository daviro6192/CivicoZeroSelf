import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getStudioDashboard(studioId: string): Promise<Record<string, unknown>> {
    const [counts, financials, recentTickets, upcomingAssemblies, ticketsToday, delinquencyTrend] = await Promise.all([
      this.getStudioCounts(studioId),
      this.getStudioFinancials(studioId),
      this.getRecentTickets(studioId),
      this.getUpcomingAssemblies(studioId),
      this.getTicketsTodayInfo(studioId),
      this.getDelinquencyTrend(studioId),
    ]);

    const balanceTrend = await this.getBalanceTrend(studioId);

    return {
      buildingsCount: counts.buildings,
      condominiCount: counts.condomini,
      openTickets: counts.openTickets,
      openTicketsDeltaYesterday: ticketsToday.delta,
      recentTicketTitles: ticketsToday.titles,
      totalDelinquency: financials.delinquency,
      totalBalance: financials.balance,
      balanceTrend,
      delinquencyTrend,
      recentTickets,
      upcomingAssemblies,
    };
  }

  private async getTicketsTodayInfo(studioId: string): Promise<{ delta: number; titles: string[] }> {
    const buildingIds = await this.getStudioBuildingIds(studioId);
    if (buildingIds.length === 0) {
      return { delta: 0, titles: [] };
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    const [openedToday, openedYesterday] = await Promise.all([
      this.prisma.client.ticket.findMany({
        where: { buildingId: { in: buildingIds }, createdAt: { gte: startOfToday } },
        select: { title: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.client.ticket.count({
        where: {
          buildingId: { in: buildingIds },
          createdAt: { gte: startOfYesterday, lt: startOfToday },
        },
      }),
    ]);

    return {
      delta: openedToday.length - openedYesterday,
      titles: openedToday.slice(0, 2).map((t) => t.title),
    };
  }

  private async getDelinquencyTrend(studioId: string): Promise<{ month: string; amount: number }[]> {
    const buildingIds = await this.getStudioBuildingIds(studioId);
    if (buildingIds.length === 0) {
      return [];
    }

    const now = new Date();
    const months: { month: string; amount: number }[] = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
      const label = `${String(date.getFullYear())}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      const result = await this.prisma.client.delinquency.aggregate({
        where: {
          buildingId: { in: buildingIds },
          createdAt: { lte: endOfMonth },
        },
        _sum: { totalOwed: true },
      });

      months.push({ month: label, amount: Number(result._sum.totalOwed ?? 0) });
    }

    return months;
  }

  async getBuildingDashboard(buildingId: string, studioId: string): Promise<Record<string, unknown>> {
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      select: {
        id: true,
        studioId: true,
        unitsCount: true,
        delinquencyTotal: true,
      },
    });

    if (!building || building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    const [condominiCount, openTickets, activeMaintenances, nextAssembly, balance] = await Promise.all([
      this.prisma.client.condomino.count({
        where: { buildingId, isActive: true },
      }),
      this.prisma.client.ticket.count({
        where: { buildingId, status: { in: ['aperto', 'in_lavorazione'] } },
      }),
      this.prisma.client.maintenance.count({
        where: {
          buildingId,
          status: { in: ['in_attesa', 'programmata', 'in_corso'] },
        },
      }),
      this.prisma.client.assembly.findFirst({
        where: { buildingId, date: { gt: new Date() } },
        orderBy: { date: 'asc' },
        select: { date: true, title: true },
      }),
      this.cashBalanceFor({ buildingId }),
    ]);

    return {
      buildingId: building.id,
      unitsCount: building.unitsCount,
      condominiCount,
      balance,
      delinquencyTotal: Number(building.delinquencyTotal),
      openTickets,
      activeMaintenances,
      nextAssemblyDate: nextAssembly?.date ? nextAssembly.date.toISOString().slice(0, 10) : undefined,
      nextAssemblyTitle: nextAssembly?.title ?? undefined,
    };
  }

  private async getStudioCounts(
    studioId: string,
  ): Promise<{ buildings: number; condomini: number; openTickets: number }> {
    const buildingIds = await this.getStudioBuildingIds(studioId);

    const [buildings, condomini, openTickets] = await Promise.all([
      this.prisma.client.building.count({ where: { studioId, isActive: true } }),
      this.prisma.client.condomino.count({
        where: { buildingId: { in: buildingIds }, isActive: true },
      }),
      this.prisma.client.ticket.count({
        where: {
          buildingId: { in: buildingIds },
          status: { in: ['aperto', 'in_lavorazione'] },
        },
      }),
    ]);

    return { buildings, condomini, openTickets };
  }

  private async getStudioFinancials(studioId: string): Promise<{ delinquency: number; balance: number }> {
    const [result, balance] = await Promise.all([
      this.prisma.client.building.aggregate({
        where: { studioId, isActive: true },
        _sum: { delinquencyTotal: true },
      }),
      this.cashBalanceFor({ building: { studioId, isActive: true } }),
    ]);

    return {
      delinquency: Number(result._sum.delinquencyTotal ?? 0),
      balance,
    };
  }

  // Cash balance is derived from active transactions (never from the stale
  // building.balance column) so deletions are reflected across dashboards.
  private async cashBalanceFor(where: Record<string, unknown>): Promise<number> {
    const [income, expenses] = await Promise.all([
      this.prisma.client.transaction.aggregate({
        where: { ...where, type: 'entrata', isActive: true },
        _sum: { amount: true },
      }),
      this.prisma.client.transaction.aggregate({
        where: { ...where, type: 'uscita', isActive: true },
        _sum: { amount: true },
      }),
    ]);
    return Number(income._sum.amount ?? 0) - Number(expenses._sum.amount ?? 0);
  }

  private async getRecentTickets(studioId: string): Promise<Record<string, unknown>[]> {
    const buildingIds = await this.getStudioBuildingIds(studioId);

    const tickets = await this.prisma.client.ticket.findMany({
      where: { buildingId: { in: buildingIds } },
      orderBy: { createdAt: 'desc' },
      take: 3,
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        createdAt: true,
        building: { select: { name: true } },
        condomino: {
          select: { user: { select: { firstName: true, lastName: true } } },
        },
      },
    });

    return tickets.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      createdAt: t.createdAt,
      buildingName: t.building.name,
      condominoName: `${t.condomino.user.firstName} ${t.condomino.user.lastName}`,
    }));
  }

  private async getUpcomingAssemblies(studioId: string): Promise<Record<string, unknown>[]> {
    const buildingIds = await this.getStudioBuildingIds(studioId);

    const assemblies = await this.prisma.client.assembly.findMany({
      where: {
        buildingId: { in: buildingIds },
        date: { gt: new Date() },
        status: { notIn: ['conclusa', 'annullata'] },
      },
      orderBy: { date: 'asc' },
      take: 3,
      select: {
        id: true,
        title: true,
        date: true,
        time: true,
        type: true,
        status: true,
        building: { select: { name: true } },
      },
    });

    return assemblies.map((a) => ({
      id: a.id,
      title: a.title,
      date: a.date.toISOString().slice(0, 10),
      time: a.time,
      type: a.type,
      status: a.status,
      buildingName: a.building.name,
    }));
  }

  private async getBalanceTrend(studioId: string): Promise<{ month: string; balance: number }[]> {
    const now = new Date();
    const months: { month: string; balance: number }[] = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const endOfMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59);
      const year = String(date.getFullYear());
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const label = `${year}-${month}`;

      const result = await this.prisma.client.transaction.aggregate({
        where: {
          building: { studioId, isActive: true },
          date: { lte: endOfMonth },
          isActive: true,
        },
        _sum: { amount: true },
      });

      months.push({ month: label, balance: Number(result._sum.amount ?? 0) });
    }

    return months;
  }

  private async getStudioBuildingIds(studioId: string): Promise<string[]> {
    const buildings = await this.prisma.client.building.findMany({
      where: { studioId, isActive: true },
      select: { id: true },
    });
    return buildings.map((b) => b.id);
  }
}
