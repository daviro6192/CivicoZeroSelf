import { Prisma } from '@prisma/client';
import {
  CondominoIbanDto,
  CondominoResponseDto,
  CondominoSummaryDto,
  CondominoUnitDto,
  CondominoUnitSummaryDto,
  RateResponseDto,
} from '@civicozero/shared';

type CondominoWithRelations = Prisma.CondominoGetPayload<{
  include: {
    user: {
      select: {
        id: true;
        firstName: true;
        lastName: true;
        email: true;
        isActive: true;
      };
    };
    unitCondomini: {
      include: {
        unit: { include: { building: { select: { id: true; name: true; studioId: true } } } };
      };
    };
    ibans: true;
  };
}>;

type CondominoWithDelinquencies = CondominoWithRelations & {
  _count: { delinquencies: number };
};

type RateRecord = Prisma.RateGetPayload<Record<string, never>>;

export type { CondominoWithRelations, CondominoWithDelinquencies };

function buildingNameFromAssignments(c: CondominoWithRelations): string {
  for (const uc of c.unitCondomini) {
    if (uc.unit.building.id === c.buildingId) {
      return uc.unit.building.name;
    }
  }
  return c.unitCondomini[0]?.unit.building.name ?? '';
}

function toUnitDto(uc: CondominoWithRelations['unitCondomini'][number]): CondominoUnitDto {
  const dto = new CondominoUnitDto();
  dto.unitId = uc.unit.id;
  dto.unitNumber = uc.unit.number;
  dto.floor = uc.unit.floor;
  dto.sqm = Number(uc.unit.sqm);
  dto.type = uc.unit.type;
  dto.millesimi = Number(uc.unit.millesimi);
  dto.titolo = uc.titolo;
  dto.isMain = uc.isMain;
  dto.foglio = uc.unit.foglio ?? undefined;
  dto.particella = uc.unit.particella ?? undefined;
  dto.subalterno = uc.unit.subalterno ?? undefined;
  dto.categoriaCatastale = uc.unit.categoriaCatastale ?? undefined;
  dto.renditaCatastale = uc.unit.renditaCatastale ? Number(uc.unit.renditaCatastale) : undefined;
  return dto;
}

function toUnitSummary(uc: CondominoWithRelations['unitCondomini'][number]): CondominoUnitSummaryDto {
  const dto = new CondominoUnitSummaryDto();
  dto.unitNumber = uc.unit.number;
  dto.floor = uc.unit.floor;
  dto.millesimi = Number(uc.unit.millesimi);
  dto.titolo = uc.titolo;
  dto.isMain = uc.isMain;
  return dto;
}

export function mapToResponse(
  condomino: CondominoWithRelations,
  totalUnpaid: number,
  buildingName?: string,
): CondominoResponseDto {
  const dto = new CondominoResponseDto();
  dto.id = condomino.id;
  dto.firstName = condomino.user.firstName;
  dto.lastName = condomino.user.lastName;
  dto.email = condomino.user.email;
  dto.phone = condomino.phone ?? undefined;
  dto.codiceFiscale = condomino.codiceFiscale ?? undefined;
  dto.buildingId = condomino.buildingId;
  dto.buildingName = buildingName ?? buildingNameFromAssignments(condomino);
  dto.units = condomino.unitCondomini.map(toUnitDto);
  dto.dateOfBirth = condomino.dateOfBirth ?? undefined;
  dto.placeOfBirth = condomino.placeOfBirth ?? undefined;
  dto.residenza = condomino.residenza ?? undefined;
  dto.isActive = condomino.isActive;
  dto.sharingMethod = condomino.sharingMethod;
  dto.totalUnpaid = totalUnpaid;
  dto.ibans = condomino.ibans.map((row) => {
    const ibanDto = new CondominoIbanDto();
    ibanDto.id = row.id;
    ibanDto.iban = row.iban;
    ibanDto.label = row.label ?? undefined;
    return ibanDto;
  });
  dto.createdAt = condomino.createdAt.toISOString();
  return dto;
}

export function mapToSummary(condomino: CondominoWithDelinquencies): CondominoSummaryDto {
  const dto = new CondominoSummaryDto();
  dto.id = condomino.id;
  dto.firstName = condomino.user.firstName;
  dto.lastName = condomino.user.lastName;
  dto.email = condomino.user.email;
  dto.buildingName = buildingNameFromAssignments(condomino);
  dto.units = condomino.unitCondomini.map(toUnitSummary);
  dto.phone = condomino.phone ?? undefined;
  dto.isDelinquent = condomino._count.delinquencies > 0;
  dto.isActive = condomino.isActive;
  dto.sharingMethod = condomino.sharingMethod;
  dto.hasUnit = condomino.unitCondomini.length > 0;
  return dto;
}

export function mapRate(
  rate: RateRecord,
  unitNumber: string,
  millesimi: number,
  titolariNames: string,
): RateResponseDto {
  const dto = new RateResponseDto();
  dto.id = rate.id;
  dto.unitId = rate.unitId;
  dto.buildingId = rate.buildingId;
  dto.unitNumber = unitNumber;
  dto.millesimi = millesimi;
  dto.titolariNames = titolariNames;
  dto.year = rate.year;
  dto.quarter = rate.quarter;
  dto.amount = Number(rate.amount);
  dto.paidAmount = Number(rate.paidAmount);
  dto.lateInterestAmount = Number(rate.lateInterestAmount);
  dto.dueDate = rate.dueDate.toISOString().split('T')[0] ?? '';
  dto.status = rate.status;
  dto.paidDate = rate.paidDate ? rate.paidDate.toISOString().split('T')[0] : undefined;
  dto.createdAt = rate.createdAt.toISOString();
  return dto;
}
