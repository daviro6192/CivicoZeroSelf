import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ApproveAccessRequestDto, AccessRequestResponseDto } from '@civicozero/shared';
import { Titolo } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { recomputeRevisoreObbligatorio } from '../buildings/revisore.helpers';

export interface AccessRequestRecord {
  id: string;
  buildingId: string;
  status: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  codiceFiscale: string | null;
  unitLabel: string | null;
  notes: string | null;
  processedAt: Date | null;
  processedById: string | null;
  rejectionReason: string | null;
  createdCondominoId: string | null;
  createdAt: Date;
  pendingIbans?: unknown;
  building?: { name: string } | null;
  processedBy?: { firstName: string; lastName: string } | null;
}

function applyOptionalFields(dto: AccessRequestResponseDto, r: AccessRequestRecord): void {
  dto.phone = r.phone ?? undefined;
  dto.codiceFiscale = r.codiceFiscale ?? undefined;
  dto.unitLabel = r.unitLabel ?? undefined;
  dto.notes = r.notes ?? undefined;
  dto.processedAt = r.processedAt ? r.processedAt.toISOString() : undefined;
  dto.processedByName = r.processedBy ? `${r.processedBy.firstName} ${r.processedBy.lastName}` : undefined;
  dto.rejectionReason = r.rejectionReason ?? undefined;
  dto.createdCondominoId = r.createdCondominoId ?? undefined;
}

export function mapAccessRequestToResponse(r: AccessRequestRecord): AccessRequestResponseDto {
  const dto = new AccessRequestResponseDto();
  dto.id = r.id;
  dto.buildingId = r.buildingId;
  dto.buildingName = r.building?.name ?? '';
  dto.status = r.status as AccessRequestResponseDto['status'];
  dto.firstName = r.firstName;
  dto.lastName = r.lastName;
  dto.email = r.email;
  dto.createdAt = r.createdAt.toISOString();
  applyOptionalFields(dto, r);
  return dto;
}

export async function verifyBuildingOwnership(
  prisma: PrismaService,
  buildingId: string,
  studioId: string,
): Promise<{ id: string; name: string; qrTokenVersion: number }> {
  const building = await prisma.client.building.findUnique({
    where: { id: buildingId },
    select: { id: true, name: true, qrTokenVersion: true, studioId: true, isActive: true },
  });
  if (!building || building.studioId !== studioId || !building.isActive) {
    throw new NotFoundException('RESOURCE_NOT_FOUND');
  }
  return { id: building.id, name: building.name, qrTokenVersion: building.qrTokenVersion };
}

export async function resolveUnitForApproval(
  prisma: PrismaService,
  buildingId: string,
  dto: ApproveAccessRequestDto,
): Promise<string | undefined> {
  if (dto.unitId) {
    const unit = await prisma.client.unit.findUnique({
      where: { id: dto.unitId },
      select: { buildingId: true },
    });
    if (!unit || unit.buildingId !== buildingId) {
      throw new BadRequestException('UNIT_NOT_FOUND_IN_BUILDING');
    }
    return dto.unitId;
  }
  if (dto.newUnit) {
    const created = await prisma.client.unit.create({
      data: {
        buildingId,
        number: dto.newUnit.number,
        floor: dto.newUnit.floor,
        type: dto.newUnit.type,
        sqm: dto.newUnit.sqm,
        millesimi: dto.newUnit.millesimi,
      },
      select: { id: true },
    });
    await recomputeRevisoreObbligatorio(prisma, buildingId);
    return created.id;
  }
  return undefined;
}

export function resolveTitolo(dto: ApproveAccessRequestDto): Titolo | undefined {
  if (!dto.unitId && !dto.newUnit) {
    return undefined;
  }
  return (dto.titolo ?? 'proprietario') as Titolo;
}
