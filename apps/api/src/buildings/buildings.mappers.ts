import { Prisma } from '@prisma/client';
import { BuildingResponseDto, UpdateBuildingDto } from '@civicozero/shared';

export type BuildingRecord = Prisma.BuildingGetPayload<Record<string, never>>;

function toOptionalNumber(value: unknown): number | undefined {
  return value ? Number(value) : undefined;
}

const UPDATE_KEYS = [
  'name',
  'address',
  'city',
  'cap',
  'province',
  'country',
  'cf',
  'iban',
  'floors',
  'elevator',
  'heating',
  'yearBuilt',
  'fiscalYearStartMonth',
  'lateInterestRate',
  'cciaaDepositOutcome',
  'dedicatedAccountVerified',
] as const;

export function buildBuildingUpdateData(dto: UpdateBuildingDto): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const key of UPDATE_KEYS) {
    if (dto[key] !== undefined) {
      fields[key] = dto[key];
    }
  }
  if (dto.cciaaDepositDate !== undefined) {
    fields.cciaaDepositDate = dto.cciaaDepositDate ? new Date(dto.cciaaDepositDate) : null;
  }
  return fields;
}

export function mapToResponse(b: BuildingRecord): BuildingResponseDto {
  const dto = new BuildingResponseDto();
  dto.id = b.id;
  dto.name = b.name;
  dto.address = b.address;
  dto.city = b.city;
  dto.cap = b.cap;
  dto.province = b.province ?? null;
  dto.country = b.country;
  dto.cf = b.cf ?? null;
  dto.iban = b.iban ?? null;
  dto.floors = b.floors;
  dto.unitsCount = b.unitsCount;
  dto.elevator = b.elevator;
  dto.heating = b.heating;
  dto.yearBuilt = toOptionalNumber(b.yearBuilt);
  dto.fiscalYearStartMonth = b.fiscalYearStartMonth;
  dto.lateInterestRate = Number(b.lateInterestRate ?? 0);
  dto.revisoreObbligatorio = b.revisoreObbligatorio;
  dto.cciaaDepositDate = b.cciaaDepositDate ? b.cciaaDepositDate.toISOString().slice(0, 10) : undefined;
  dto.cciaaDepositOutcome = b.cciaaDepositOutcome ?? undefined;
  dto.dedicatedAccountVerified = b.dedicatedAccountVerified;
  dto.balance = Number(b.balance);
  dto.reserveFund = Number(b.reserveFund);
  dto.delinquencyTotal = Number(b.delinquencyTotal);
  dto.studioId = b.studioId;
  dto.isActive = b.isActive;
  dto.createdAt = b.createdAt.toISOString();
  dto.updatedAt = b.updatedAt.toISOString();
  return dto;
}
