import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { F24ResponseDto, F24AlertsResponseDto, MarkF24PaidDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { F24Service } from './f24.service';
import { todayUtc } from './f24.helpers';
import { F24_INCLUDE, F24WithRelations, mapF24ToResponse } from './f24.mappers';

const DUE_SOON_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

interface AdminNotification {
  type: string;
  title: string;
  body: string;
  link?: string;
}

// F24 state machine (to_download -> downloaded -> paid) and deadline alerts.
@Injectable()
export class F24StateService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly f24Service: F24Service,
    private readonly notifications: NotificationsService,
  ) {}

  async markDownloaded(id: string, studioId: string): Promise<F24ResponseDto> {
    const f24 = await this.resolve(id, studioId);
    if (f24.state !== 'to_download') {
      return mapF24ToResponse(f24);
    }
    const updated = await this.prisma.client.f24Model.update({
      where: { id },
      data: { state: 'downloaded' },
      include: F24_INCLUDE,
    });
    return mapF24ToResponse(updated);
  }

  async markPaid(id: string, studioId: string, dto: MarkF24PaidDto): Promise<F24ResponseDto> {
    const f24 = await this.resolve(id, studioId);
    if (f24.state === 'paid') {
      throw new ConflictException('F24_ALREADY_PAID');
    }
    const updated = await this.prisma.client.f24Model.update({
      where: { id },
      data: { state: 'paid', paidAt: dto.paidDate ? new Date(dto.paidDate) : todayUtc() },
      include: F24_INCLUDE,
    });
    return mapF24ToResponse(updated);
  }

  // Unpaid f24: already due (blocking) plus due within the next days.
  async getAlerts(studioId: string): Promise<F24AlertsResponseDto> {
    const today = todayUtc();
    const soonLimit = new Date(today.getTime() + DUE_SOON_DAYS * DAY_MS);
    const models = await this.prisma.client.f24Model.findMany({
      where: { building: { studioId }, state: { not: 'paid' }, dueDate: { lte: soonLimit } },
      include: F24_INCLUDE,
      orderBy: { dueDate: 'asc' },
    });
    const mapped = models.map(mapF24ToResponse);
    const todayIso = today.toISOString().slice(0, 10);
    return {
      overdue: mapped.filter((f24) => f24.dueDate <= todayIso),
      dueSoon: mapped.filter((f24) => f24.dueDate > todayIso),
    };
  }

  // Pushes a notification to the studio admins the first time the pending
  // withholdings of a building cross the configured threshold.
  async notifyThresholdCrossing(buildingId: string, addedAmount: number): Promise<void> {
    if (addedAmount <= 0) {
      return;
    }
    const threshold = this.f24Service.threshold();
    const pending = await this.prisma.client.withholdingDebt.aggregate({
      _sum: { amount: true },
      where: { buildingId, f24Id: null },
    });
    const after = Number(pending._sum.amount ?? 0);
    const before = after - addedAmount;
    if (after < threshold || before >= threshold) {
      return;
    }
    const building = await this.prisma.client.building.findUnique({
      where: { id: buildingId },
      select: { name: true, studioId: true },
    });
    if (!building) {
      return;
    }
    await this.notifyStudioAdmins(building.studioId, {
      type: 'payment',
      title: 'Ritenute sopra soglia',
      body: `Le ritenute da versare di ${building.name} hanno superato la soglia di sbarramento: genera l'F24.`,
      link: `/studio/finanze?tab=f24&buildingId=${buildingId}`,
    });
  }

  async notifyStudioAdmins(studioId: string, data: AdminNotification): Promise<void> {
    const admins = await this.prisma.client.user.findMany({
      where: { studioId, role: 'admin', isActive: true },
      select: { id: true },
    });
    for (const admin of admins) {
      await this.notifications.create(admin.id, data);
    }
  }

  private async resolve(id: string, studioId: string): Promise<F24WithRelations & { state: string }> {
    const f24 = await this.prisma.client.f24Model.findUnique({
      where: { id },
      include: { ...F24_INCLUDE, building: { select: { name: true, studioId: true } } },
    });
    if (!f24 || f24.building.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return f24;
  }
}
