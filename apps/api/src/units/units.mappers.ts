import { Prisma } from '@prisma/client';
import { UnitResponseDto, UnitCondominoDto, UpdateUnitDto } from '@civicozero/shared';

export type UnitWithTitolari = Prisma.UnitGetPayload<{
  include: {
    unitCondomini: {
      include: {
        condomino: { include: { user: { select: { firstName: true; lastName: true } } } };
      };
    };
  };
}>;

function toOptionalString(value: string | null | undefined): string | undefined {
  return value ?? undefined;
}

function toOptionalNumber(value: unknown): number | undefined {
  return value ? Number(value) : undefined;
}

const UPDATE_KEYS = [
  'floor',
  'number',
  'type',
  'sqm',
  'millesimi',
  'foglio',
  'particella',
  'subalterno',
  'categoriaCatastale',
  'renditaCatastale',
  'occupantsCount',
] as const;

export function buildUnitUpdateData(dto: UpdateUnitDto): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const key of UPDATE_KEYS) {
    if (dto[key] !== undefined) {
      fields[key] = dto[key];
    }
  }
  return fields;
}

export function mapTitolare(uc: UnitWithTitolari['unitCondomini'][number]): UnitCondominoDto {
  const dto = new UnitCondominoDto();
  dto.id = uc.id;
  dto.condominoId = uc.condominoId;
  dto.condominoName = `${uc.condomino.user.firstName} ${uc.condomino.user.lastName}`.trim();
  dto.titolo = uc.titolo;
  dto.isMain = uc.isMain;
  return dto;
}

export function mapToResponse(u: UnitWithTitolari): UnitResponseDto {
  const dto = new UnitResponseDto();
  dto.id = u.id;
  dto.buildingId = u.buildingId;
  dto.floor = u.floor;
  dto.number = u.number;
  dto.type = u.type;
  dto.sqm = Number(u.sqm);
  dto.millesimi = Number(u.millesimi);
  dto.condomini = u.unitCondomini.map(mapTitolare);
  dto.foglio = toOptionalString(u.foglio);
  dto.particella = toOptionalString(u.particella);
  dto.subalterno = toOptionalString(u.subalterno);
  dto.categoriaCatastale = toOptionalString(u.categoriaCatastale);
  dto.renditaCatastale = toOptionalNumber(u.renditaCatastale);
  dto.occupantsCount = u.occupantsCount ?? undefined;
  dto.createdAt = u.createdAt.toISOString();
  return dto;
}
