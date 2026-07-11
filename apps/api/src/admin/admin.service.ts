import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { AuthService } from '../auth/auth.service';
import {
  AdminStudioResponseDto,
  AdminDashboardDto,
  EmailJobResponseDto,
  AdminSubscriptionDto,
  AdminPaymentDto,
  AdminActivityLogDto,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';

interface QueueStats {
  queued: number;
  processing: number;
  sent: number;
  failed: number;
  dead: number;
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  async getStudio(studioId: string): Promise<AdminStudioResponseDto> {
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      include: {
        plan: { select: { name: true } },
        buildings: { select: { id: true } },
        users: { select: { id: true, role: true } },
        subscriptions: {
          where: { status: 'active' },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { status: true },
        },
      },
    });
    if (!studio) {
      throw new NotFoundException('STUDIO_NOT_FOUND');
    }
    const dto = new AdminStudioResponseDto();
    dto.id = studio.id;
    dto.name = studio.name;
    dto.city = studio.city ?? '';
    dto.plan = studio.plan.name;
    dto.subscriptionStatus = studio.subscriptions[0]?.status as AdminStudioResponseDto['subscriptionStatus'];
    dto.buildingsCount = studio.buildings.length;
    dto.condominiCount = studio.users.filter((u) => u.role === 'condomino').length;
    dto.staffCount = studio.users.filter((u) => u.role === 'staff' || u.role === 'admin').length;
    dto.createdAt = studio.createdAt.toISOString();
    return dto;
  }

  async listActivityLog(limit = 50): Promise<AdminActivityLogDto[]> {
    const entries = await this.prisma.client.adminActivityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return entries.map((e) => {
      const dto = new AdminActivityLogDto();
      dto.id = e.id;
      dto.timestamp = e.createdAt.toISOString();
      dto.action = e.action;
      dto.actor = e.actorLabel;
      dto.target = e.target;
      dto.type = e.type;
      return dto;
    });
  }

  async listSuperusers(): Promise<
    { id: string; email: string; firstName: string; lastName: string; isActive: boolean; createdAt: Date }[]
  > {
    const users = await this.prisma.client.user.findMany({
      where: { role: 'superuser' },
      select: { id: true, email: true, firstName: true, lastName: true, isActive: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return users;
  }

  async inviteSuperuser(input: { firstName: string; lastName: string; email: string }): Promise<void> {
    const existing = await this.prisma.client.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ConflictException('USER_ALREADY_EXISTS');
    }
    const placeholderPassword = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
    await this.prisma.client.user.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        passwordHash: placeholderPassword,
        role: 'superuser',
        isActive: true,
        onboardingCompleted: true,
      },
    });
    await this.authService.forgotPassword(input.email);
  }

  async resetStudioAdminPassword(studioId: string): Promise<void> {
    const admin = await this.prisma.client.user.findFirst({
      where: { studioId, role: 'admin' },
      select: { email: true },
    });
    if (!admin) {
      throw new NotFoundException('STUDIO_ADMIN_NOT_FOUND');
    }
    await this.authService.forgotPassword(admin.email);
  }

  async getEmailQueueStats(): Promise<QueueStats> {
    const counts = await this.prisma.client.emailJob.groupBy({
      by: ['status'],
      _count: true,
    });

    const stats: QueueStats = { queued: 0, processing: 0, sent: 0, failed: 0, dead: 0 };
    for (const row of counts) {
      const key = row.status as keyof QueueStats;
      if (key in stats) {
        stats[key] = row._count;
      }
    }
    return stats;
  }

  async listStudios(): Promise<AdminStudioResponseDto[]> {
    const studios = await this.prisma.client.studio.findMany({
      include: {
        plan: { select: { name: true } },
        buildings: { select: { id: true } },
        users: { select: { id: true, role: true } },
        subscriptions: {
          where: { status: 'active' },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return studios.map((s) => {
      const dto = new AdminStudioResponseDto();
      dto.id = s.id;
      dto.name = s.name;
      dto.city = s.city ?? '';
      dto.plan = s.plan.name;
      dto.subscriptionStatus = s.subscriptions[0]?.status as AdminStudioResponseDto['subscriptionStatus'];
      dto.buildingsCount = s.buildings.length;
      dto.condominiCount = s.users.filter((u) => u.role === 'condomino').length;
      dto.staffCount = s.users.filter((u) => u.role === 'staff' || u.role === 'admin').length;
      dto.createdAt = s.createdAt.toISOString();
      return dto;
    });
  }

  async getDashboard(): Promise<AdminDashboardDto> {
    const [totalStudios, totalUsers, totalBuildings, activeSubscriptions, revenueResult] = await Promise.all([
      this.prisma.client.studio.count(),
      this.prisma.client.user.count(),
      this.prisma.client.building.count(),
      this.prisma.client.subscription.count({ where: { status: 'active' } }),
      this.prisma.client.payment.aggregate({
        where: { status: 'paid' },
        _sum: { amount: true },
      }),
    ]);
    const dto = new AdminDashboardDto();
    dto.totalStudios = totalStudios;
    dto.totalUsers = totalUsers;
    dto.totalBuildings = totalBuildings;
    dto.activeSubscriptions = activeSubscriptions;
    dto.revenue = revenueResult._sum.amount ?? 0;
    return dto;
  }

  async listEmailQueueJobs(limit = 20): Promise<EmailJobResponseDto[]> {
    const jobs = await this.prisma.client.emailJob.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return jobs.map((j) => {
      const dto = new EmailJobResponseDto();
      dto.id = j.id;
      dto.recipientEmail = j.recipientEmail;
      dto.templateSlug = j.templateSlug;
      dto.status = j.status as EmailJobResponseDto['status'];
      dto.attempts = j.attempts;
      dto.lastError = j.lastError ?? undefined;
      dto.createdAt = j.createdAt.toISOString();
      dto.sentAt = j.sentAt?.toISOString();
      return dto;
    });
  }

  async listSubscriptions(): Promise<AdminSubscriptionDto[]> {
    const subs = await this.prisma.client.subscription.findMany({
      include: {
        studio: { select: { name: true } },
        plan: { select: { name: true, price: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return subs.map((s) => {
      const dto = new AdminSubscriptionDto();
      dto.id = s.id;
      dto.studioId = s.studioId;
      dto.studioName = s.studio.name;
      dto.planName = s.plan.name;
      dto.status = s.status as AdminSubscriptionDto['status'];
      dto.currentPeriodEnd = s.currentPeriodEnd.toISOString();
      dto.amount = Number(s.plan.price);
      return dto;
    });
  }

  async listPayments(): Promise<AdminPaymentDto[]> {
    const payments = await this.prisma.client.payment.findMany({
      include: {
        subscription: {
          include: {
            studio: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return payments.map((p) => {
      const dto = new AdminPaymentDto();
      dto.id = p.id;
      dto.studioId = p.subscription.studio.id;
      dto.studioName = p.subscription.studio.name;
      dto.amount = p.amount;
      dto.currency = p.currency;
      dto.status = p.status as AdminPaymentDto['status'];
      dto.paidAt = p.paidAt?.toISOString();
      dto.invoiceId = p.stripeInvoiceId ?? undefined;
      dto.createdAt = p.createdAt.toISOString();
      return dto;
    });
  }

  async getEmailQueueStatsByStudio(): Promise<Record<string, Record<string, number>>> {
    const results = await this.prisma.client.emailJob.groupBy({
      by: ['studioId', 'status'],
      _count: true,
    });

    const byStudio: Record<string, Record<string, number>> = {};
    for (const row of results) {
      const sid = row.studioId ?? 'system';
      const entry = byStudio[sid] ?? { queued: 0, processing: 0, sent: 0, failed: 0, dead: 0 };
      entry[row.status] = row._count;
      byStudio[sid] = entry;
    }
    return byStudio;
  }
}
