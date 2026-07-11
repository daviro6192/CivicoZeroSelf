import { FieldDefine } from '../../decorators';
import { MAJORITY_TYPES, MajorityType } from '../../types/enums';

export class CreateResolutionDto {
  @FieldDefine({
    description: 'resolution title',
    minLength: 5,
    maxLength: 300,
    example: 'Approvazione rendiconto consuntivo 2025',
  })
  title: string;

  @FieldDefine({ description: 'resolution description', maxLength: 2000, required: false })
  description?: string;

  @FieldDefine({ description: 'type of majority required', values: MAJORITY_TYPES, example: 'ordinaria' })
  majorityType: MajorityType;

  @FieldDefine({ description: 'millesimi voting in favor', type: 'float', example: 550 })
  votesFor: number;

  @FieldDefine({ description: 'millesimi voting against', type: 'float', example: 70 })
  votesAgainst: number;
}

export class UpdateResolutionDto {
  @FieldDefine({ description: 'resolution title', minLength: 5, maxLength: 300, required: false })
  title?: string;

  @FieldDefine({ description: 'resolution description, null to clear', maxLength: 2000, required: false })
  description?: string | null;

  @FieldDefine({ description: 'type of majority required', values: MAJORITY_TYPES, required: false })
  majorityType?: MajorityType;

  @FieldDefine({ description: 'millesimi voting in favor', type: 'float', min: 0, required: false })
  votesFor?: number;

  @FieldDefine({ description: 'millesimi voting against', type: 'float', min: 0, required: false })
  votesAgainst?: number;
}

export class ResolutionResponseDto {
  @FieldDefine({ description: 'resolution id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'assembly id', format: 'uuid' })
  assemblyId: string;

  @FieldDefine({ description: 'title', example: 'Approvazione rendiconto consuntivo 2025' })
  title: string;

  @FieldDefine({ description: 'description', required: false })
  description?: string;

  @FieldDefine({ description: 'type of majority required', values: MAJORITY_TYPES, example: 'ordinaria' })
  majorityType: MajorityType;

  @FieldDefine({ description: 'whether resolution was approved', type: 'boolean', example: true })
  approved: boolean;

  @FieldDefine({ description: 'millesimi in favor', type: 'float', example: 550 })
  votesFor: number;

  @FieldDefine({ description: 'millesimi against', type: 'float', example: 70 })
  votesAgainst: number;
}
