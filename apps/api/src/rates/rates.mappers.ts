import { Prisma } from '@prisma/client';
import { RateResponseDto, NON_TENANT_TITOLI } from '@civicozero/shared';

type RateWithRelations = Prisma.RateGetPayload<{
  include: {
    unit: {
      include: {
        unitCondomini: {
          include: { condomino: { include: { user: { select: { firstName: true; lastName: true } } } } };
        };
      };
    };
  };
}>;

function toOptionalDate(d: Date | null | undefined): string | undefined {
  return d ? d.toISOString().split('T')[0] : undefined;
}

const NON_TENANT_SET = new Set<string>(NON_TENANT_TITOLI as unknown as string[]);

function buildTitolariNames(rate: RateWithRelations): string {
  const names: string[] = [];
  for (const uc of rate.unit.unitCondomini) {
    if (NON_TENANT_SET.has(uc.titolo as unknown as string)) {
      names.push(`${uc.condomino.user.firstName} ${uc.condomino.user.lastName}`.trim());
    }
  }
  return names.join(', ');
}

export function mapToResponse(rate: RateWithRelations): RateResponseDto {
  const dto = new RateResponseDto();
  dto.id = rate.id;
  dto.unitId = rate.unitId;
  dto.buildingId = rate.buildingId;
  dto.unitNumber = rate.unit.number;
  dto.millesimi = Number(rate.unit.millesimi);
  dto.titolariNames = buildTitolariNames(rate);
  dto.year = rate.year;
  dto.quarter = rate.quarter;
  dto.amount = Number(rate.amount);
  dto.paidAmount = Number(rate.paidAmount);
  dto.lateInterestAmount = Number(rate.lateInterestAmount);
  dto.dueDate = rate.dueDate.toISOString().split('T')[0] ?? '';
  dto.status = rate.status;
  dto.paidDate = toOptionalDate(rate.paidDate);
  dto.createdAt = rate.createdAt.toISOString();
  return dto;
}

export type RateWithStudio = RateWithRelations & { building: { studioId: string } };

export type { RateWithRelations };
