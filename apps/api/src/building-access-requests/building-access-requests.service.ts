import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as QRCode from 'qrcode';
import {
  AccessRequestResponseDto,
  ApproveAccessRequestDto,
  GenerateBuildingQrResponseDto,
  ListAccessRequestsQueryDto,
  PaginatedResponseDto,
  PublicBuildingInfoDto,
  PublicCreateAccessRequestDto,
  RejectAccessRequestDto,
  buildPaginationMeta,
  paginateQuery,
} from '@civicozero/shared';
import { PrismaService } from '../prisma/prisma.service';
import { CondominiService } from '../condomini/condomini.service';
import { BuildingAccessTokenService } from './building-access-token.service';
import { BuildingAccessRequestsNotifier } from './building-access-requests.notifier';
import {
  AccessRequestRecord,
  mapAccessRequestToResponse,
  resolveTitolo,
  resolveUnitForApproval,
  verifyBuildingOwnership,
} from './building-access-requests.helpers';

const REQUEST_INCLUDE = {
  building: { select: { name: true } },
  processedBy: { select: { firstName: true, lastName: true } },
} as const;

function parsePendingIbans(raw: unknown): { iban: string; label?: string }[] | undefined {
  if (!Array.isArray(raw)) {
    return undefined;
  }
  const entries: { iban: string; label?: string }[] = [];
  for (const item of raw) {
    if (item && typeof item === 'object' && 'iban' in item && typeof (item as { iban: unknown }).iban === 'string') {
      const cast = item as { iban: string; label?: unknown };
      entries.push({
        iban: cast.iban,
        label: typeof cast.label === 'string' ? cast.label : undefined,
      });
    }
  }
  return entries.length > 0 ? entries : undefined;
}

@Injectable()
export class BuildingAccessRequestsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly token: BuildingAccessTokenService,
    private readonly notifier: BuildingAccessRequestsNotifier,
    private readonly condomini: CondominiService,
  ) {}

  async generateQr(buildingId: string, studioId: string): Promise<GenerateBuildingQrResponseDto> {
    const building = await verifyBuildingOwnership(this.prisma, buildingId, studioId);
    const newVersion = building.qrTokenVersion + 1;
    await this.prisma.client.building.update({
      where: { id: buildingId },
      data: { qrTokenVersion: newVersion },
    });
    const { token, expiresAt } = await this.token.sign(buildingId, newVersion);
    const url = this.token.buildPublicUrl(token);
    const qrDataUrl = await QRCode.toDataURL(url);
    return {
      url,
      qrDataUrl,
      expiresAt: expiresAt.toISOString(),
      version: newVersion,
    };
  }

  async getPublicBuildingInfo(rawToken: string): Promise<PublicBuildingInfoDto> {
    const verified = await this.token.verify(rawToken);
    const building = await this.prisma.client.building.findUnique({
      where: { id: verified.buildingId },
      select: { name: true, address: true, city: true, cap: true, isActive: true },
    });
    if (!building || !building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return { name: building.name, address: building.address, city: building.city, cap: building.cap };
  }

  async createPublic(
    rawToken: string,
    dto: PublicCreateAccessRequestDto,
    ipAddress: string | null,
  ): Promise<{ success: true }> {
    const verified = await this.token.verify(rawToken);
    await this.assertNoPendingDuplicate(verified.buildingId, dto.email);
    const building = await this.prisma.client.building.findUnique({
      where: { id: verified.buildingId },
      select: { name: true, isActive: true },
    });
    if (!building || !building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const cleanedIbans = (dto.ibans ?? [])
      .filter((i) => i.iban.trim().length > 0)
      .map((i) => ({ iban: i.iban.trim(), label: i.label?.trim() || null }));
    const created = await this.prisma.client.buildingAccessRequest.create({
      data: {
        buildingId: verified.buildingId,
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        email: dto.email.trim().toLowerCase(),
        phone: dto.phone ?? null,
        codiceFiscale: dto.codiceFiscale ?? null,
        unitLabel: dto.unitLabel ?? null,
        notes: dto.notes ?? null,
        ipAddress,
        pendingIbans: cleanedIbans.length > 0 ? cleanedIbans : undefined,
      },
    });
    await this.notifier.notifyAdmins({
      buildingId: verified.buildingId,
      buildingName: building.name,
      requestId: created.id,
      applicantName: `${dto.firstName} ${dto.lastName}`.trim(),
    });
    return { success: true };
  }

  async list(
    buildingId: string,
    studioId: string,
    query: ListAccessRequestsQueryDto,
  ): Promise<PaginatedResponseDto<AccessRequestResponseDto>> {
    await verifyBuildingOwnership(this.prisma, buildingId, studioId);
    const where: Record<string, unknown> = { buildingId };
    if (query.status) {
      where.status = query.status;
    }
    const [items, total] = await Promise.all([
      this.prisma.client.buildingAccessRequest.findMany({
        where,
        include: REQUEST_INCLUDE,
        ...paginateQuery(query),
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.client.buildingAccessRequest.count({ where }),
    ]);
    const data = (items as unknown as AccessRequestRecord[]).map((r) => mapAccessRequestToResponse(r));
    return { data, meta: buildPaginationMeta(total, query) } as PaginatedResponseDto<AccessRequestResponseDto>;
  }

  async get(id: string, studioId: string): Promise<AccessRequestResponseDto> {
    const record = await this.findOwnedRequest(id, studioId);
    return mapAccessRequestToResponse(record);
  }

  async approve(
    id: string,
    studioId: string,
    processedById: string,
    dto: ApproveAccessRequestDto,
  ): Promise<AccessRequestResponseDto> {
    const record = await this.findOwnedRequest(id, studioId);
    this.assertPending(record);
    const unitId = await resolveUnitForApproval(this.prisma, record.buildingId, dto);
    const titolo = resolveTitolo(dto);
    const condomino = await this.condomini.create(studioId, {
      firstName: record.firstName,
      lastName: record.lastName,
      email: record.email,
      phone: record.phone ?? undefined,
      codiceFiscale: record.codiceFiscale ?? undefined,
      buildingId: record.buildingId,
      unitId,
      titolo,
      sendInvite: true,
      ibans: parsePendingIbans(record.pendingIbans),
    });
    await this.prisma.client.buildingAccessRequest.update({
      where: { id },
      data: {
        status: 'approved',
        processedAt: new Date(),
        processedById,
        createdCondominoId: condomino.id,
      },
    });
    return this.get(id, studioId);
  }

  async reject(
    id: string,
    studioId: string,
    processedById: string,
    dto: RejectAccessRequestDto,
  ): Promise<AccessRequestResponseDto> {
    const record = await this.findOwnedRequest(id, studioId);
    this.assertPending(record);
    await this.prisma.client.buildingAccessRequest.update({
      where: { id },
      data: {
        status: 'rejected',
        processedAt: new Date(),
        processedById,
        rejectionReason: dto.reason ?? null,
      },
    });
    return this.get(id, studioId);
  }

  private assertPending(record: AccessRequestRecord): void {
    if (record.status !== 'pending') {
      throw new ConflictException('REQUEST_ALREADY_PROCESSED');
    }
  }

  private async assertNoPendingDuplicate(buildingId: string, email: string): Promise<void> {
    const normalized = email.trim().toLowerCase();
    const existing = await this.prisma.client.buildingAccessRequest.findFirst({
      where: { buildingId, email: normalized, status: 'pending' },
      select: { id: true },
    });
    if (existing) {
      throw new BadRequestException('REQUEST_ALREADY_PENDING');
    }
  }

  private async findOwnedRequest(id: string, studioId: string): Promise<AccessRequestRecord> {
    const record = await this.prisma.client.buildingAccessRequest.findUnique({
      where: { id },
      include: { ...REQUEST_INCLUDE, building: { select: { name: true, studioId: true, isActive: true } } },
    });
    if (!record) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    const building = (record as unknown as { building: { studioId: string; isActive: boolean } | null }).building;
    if (!building || building.studioId !== studioId || !building.isActive) {
      throw new NotFoundException('RESOURCE_NOT_FOUND');
    }
    return record as unknown as AccessRequestRecord;
  }
}
