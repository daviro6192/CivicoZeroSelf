import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomUUID as uuid } from 'crypto';
import { ConfigService } from '@nestjs/config';
import { UpdateStudioDto, SmtpConfigDto, StudioInviteCondominoDto } from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { EmailQueueService } from '../email/email-queue.service';
import { renderStaffInvite, renderStaffDisabled } from '../email/templates/render';
import { loadStudioFooterInfo } from '../email/studio-info.helper';
import { CondominiService } from '../condomini/condomini.service';
import { USER_PROFILE_SELECT } from '../auth/types';

interface StaffInviteInput {
  email: string;
  firstName: string;
  lastName: string;
  permissions?: Record<string, boolean>;
}

@Injectable()
export class StudioService {
  private readonly appUrl: string;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly emailQueue: EmailQueueService,
    private readonly condominiService: CondominiService,
  ) {
    this.appUrl = this.config.getOrThrow<string>('APP_URL');
  }

  async getStudio(studioId: string): Promise<Record<string, unknown>> {
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      include: { plan: { select: { name: true } } },
    });
    if (!studio) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return { ...studio, plan: studio.plan.name } as unknown as Record<string, unknown>;
  }

  async updateStudio(studioId: string, dto: UpdateStudioDto): Promise<Record<string, unknown>> {
    await this.prisma.client.studio.update({
      where: { id: studioId },
      data: {
        name: dto.name,
        city: dto.city,
        address: dto.address,
        phone: dto.phone,
        email: dto.email,
        piva: dto.piva,
        codiceFiscale: dto.codiceFiscale,
        pec: dto.pec,
        website: dto.website,
        brandingConfig: dto.brandingConfig,
        delinquencyReminderDays: dto.delinquencyReminderDays,
      },
    });
    return this.getStudio(studioId);
  }

  async getStaff(studioId: string): Promise<Record<string, unknown>[]> {
    const users = await this.prisma.client.user.findMany({
      where: { studioId, role: { in: ['admin', 'staff'] } },
      orderBy: { createdAt: 'desc' },
      select: USER_PROFILE_SELECT,
    });
    return users as unknown as Record<string, unknown>[];
  }

  async inviteStaff(studioId: string, input: StaffInviteInput): Promise<Record<string, unknown>> {
    const existing = await this.prisma.client.user.findUnique({
      where: { email: input.email },
    });
    if (existing) {
      throw new ConflictException('DUPLICATE_ENTRY');
    }

    await this.checkStaffLimit(studioId);

    const activationToken = uuid();
    const tempPassword = await bcrypt.hash(uuid(), 12);

    const user = await this.prisma.client.user.create({
      data: {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        passwordHash: tempPassword,
        role: 'staff',
        studioId,
        isActive: false,
        activationToken,
        onboardingChecklist: input.permissions ? input.permissions : undefined,
      },
      select: USER_PROFILE_SELECT,
    });

    const activationUrl = `${this.appUrl}/activate?token=${activationToken}`;
    const studioInfo = await loadStudioFooterInfo(this.prisma, studioId);
    const html = await renderStaffInvite({
      activationUrl,
      studioName: studioInfo?.name,
      isResend: false,
      studioInfo,
    });
    await this.emailQueue.enqueue({
      to: input.email,
      subject: 'Invito CivicoZero',
      html,
      studioId,
      templateSlug: 'staff_invite',
    });

    return user as unknown as Record<string, unknown>;
  }

  async removeStaff(studioId: string, staffId: string): Promise<void> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: staffId },
    });
    if (!user || user.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (user.role === 'admin') {
      throw new ForbiddenException('Cannot remove admin');
    }

    await this.prisma.client.user.update({
      where: { id: staffId },
      data: { isActive: false },
    });

    const studioInfo = await loadStudioFooterInfo(this.prisma, studioId);
    const html = await renderStaffDisabled({
      staffName: `${user.firstName} ${user.lastName}`,
      studioName: studioInfo?.name,
      disabledAt: new Date().toLocaleDateString('it-IT'),
      studioInfo,
    });
    await this.emailQueue.enqueue({
      to: user.email,
      subject: 'Accesso disattivato',
      html,
      studioId,
      templateSlug: 'staff_disabled',
    });
  }

  async getSmtpConfig(studioId: string): Promise<Record<string, unknown> | null> {
    const config = await this.prisma.client.smtpConfig.findUnique({
      where: { studioId },
      select: {
        id: true,
        smtpHost: true,
        smtpPort: true,
        smtpUser: true,
        smtpPassword: true,
        senderEmail: true,
        senderName: true,
        useTls: true,
        studioId: true,
        updatedAt: true,
      },
    });
    if (!config) {
      return null;
    }
    const { smtpPassword, ...rest } = config;
    return { ...rest, passwordSet: !!smtpPassword } as unknown as Record<string, unknown>;
  }

  async getStorageUsage(studioId: string): Promise<{
    usedMb: number;
    maxMb: number;
    percentageUsed: number;
    warningThreshold: number;
  }> {
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      include: { plan: { select: { maxStorageMb: true } } },
    });
    if (!studio) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const result = (await this.prisma.client.document.aggregate({
      where: { building: { studioId } },
      _sum: { size: true },
    })) as { _sum: { size: number | null } };
    const usedBytes = result._sum.size ?? 0;
    const maxMb = studio.plan.maxStorageMb;
    const usedMb = Math.round((usedBytes / (1024 * 1024)) * 100) / 100;
    const percentageUsed = maxMb > 0 ? Math.min(100, Math.round((usedMb / maxMb) * 10000) / 100) : 0;
    return { usedMb, maxMb, percentageUsed, warningThreshold: 80 };
  }

  async updateSmtpConfig(studioId: string, dto: SmtpConfigDto): Promise<Record<string, unknown>> {
    const smtpData = {
      smtpHost: dto.smtpHost,
      smtpPort: dto.smtpPort,
      smtpUser: dto.smtpUser,
      smtpPassword: dto.smtpPassword,
      senderEmail: dto.senderEmail,
      senderName: dto.senderName,
      useTls: dto.useTls,
    };
    await this.prisma.client.smtpConfig.upsert({
      where: { studioId },
      create: {
        studio: { connect: { id: studioId } },
        ...smtpData,
      },
      update: smtpData,
    });
    return this.getSmtpConfig(studioId) as Promise<Record<string, unknown>>;
  }

  async inviteCondomino(studioId: string, dto: StudioInviteCondominoDto): Promise<Record<string, unknown>> {
    const result = await this.condominiService.create(studioId, {
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      buildingId: dto.buildingId,
      unitId: '',
      sendInvite: dto.sendEmail,
    });

    let qrCode: string | undefined;
    if (dto.generateQr) {
      const inviteResult = await this.condominiService.invite(result.id, studioId, {
        sendEmail: false,
        generateQr: true,
      });
      qrCode = inviteResult.qrCode;
    }

    return Object.assign({}, result, { qrCode }) as unknown as Record<string, unknown>;
  }

  async resendStaffInvite(studioId: string, staffId: string): Promise<{ message: string }> {
    const user = await this.prisma.client.user.findUnique({ where: { id: staffId } });
    if (!user || user.studioId !== studioId) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    if (user.isActive) {
      throw new BadRequestException('User is already active');
    }

    const activationToken = uuid();
    await this.prisma.client.user.update({
      where: { id: staffId },
      data: { activationToken },
    });

    const activationUrl = `${this.appUrl}/activate?token=${activationToken}`;
    const html = await renderStaffInvite({ activationUrl, isResend: true });
    await this.emailQueue.enqueue({
      to: user.email,
      subject: 'Invito CivicoZero - Promemoria',
      html,
      studioId,
      templateSlug: 'staff_invite',
    });

    return { message: 'Invite resent' };
  }

  private async checkStaffLimit(studioId: string): Promise<void> {
    const studio = await this.prisma.client.studio.findUnique({
      where: { id: studioId },
      include: { plan: { select: { maxStaff: true } } },
    });
    if (!studio) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }

    const staffCount = await this.prisma.client.user.count({
      where: { studioId, role: { in: ['admin', 'staff'] } },
    });

    if (staffCount >= studio.plan.maxStaff) {
      throw new ForbiddenException('STAFF_LIMIT_REACHED');
    }
  }
}
