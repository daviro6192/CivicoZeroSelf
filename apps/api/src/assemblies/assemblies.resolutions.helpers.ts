import { BadRequestException } from '@nestjs/common';
import { ResolutionResponseDto } from '@civicozero/shared';
import { AssemblyRecord, toNum } from './assemblies.mappers';

export function assertValidDelegate(assembly: AssemblyRecord, condominoId: string, delegateTo: string): void {
  if (delegateTo === condominoId) {
    throw new BadRequestException('CANNOT_DELEGATE_SELF');
  }
  const delegate = (assembly.participants ?? []).find((p) => p.condominoId === delegateTo);
  if (!delegate) {
    throw new BadRequestException('INVALID_DELEGATE');
  }
}

export interface ResolutionRow {
  id: string;
  assemblyId: string;
  title: string;
  description: string | null;
  majorityType: string;
  approved: boolean;
  votesFor: unknown;
  votesAgainst: unknown;
}

export function toResolutionDto(r: ResolutionRow): ResolutionResponseDto {
  return {
    id: r.id,
    assemblyId: r.assemblyId,
    title: r.title,
    description: r.description ?? undefined,
    majorityType: r.majorityType as ResolutionResponseDto['majorityType'],
    approved: r.approved,
    votesFor: toNum(r.votesFor),
    votesAgainst: toNum(r.votesAgainst),
  };
}
