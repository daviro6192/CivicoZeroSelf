import { ArrayMaxSize } from 'class-validator';
import { FieldDefine } from '../../decorators';
import { UNIT_TYPES, UnitType } from '../../types/enums';
import { BulkCreateCondominoItemDto } from '../condomini';

// --- Item: unit ---

export class BulkCreateUnitItemDto {
  @FieldDefine({ description: 'unit number or label, unique within the building', example: '12A' })
  number: string;

  @FieldDefine({ description: 'floor number', type: 'number', min: -5, max: 100, example: 3 })
  floor: number;

  @FieldDefine({ description: 'unit type', values: UNIT_TYPES })
  type: UnitType;

  @FieldDefine({ description: 'surface area in square meters', type: 'float', min: 1, example: 85.5 })
  sqm: number;

  @FieldDefine({ description: 'millesimi share', type: 'float', min: 0, max: 1000, example: 120 })
  millesimi: number;

  @FieldDefine({ description: 'cadastral sheet', required: false, example: '125' })
  foglio?: string;

  @FieldDefine({ description: 'cadastral parcel', required: false, example: '340' })
  particella?: string;

  @FieldDefine({ description: 'cadastral sub-unit', required: false, example: '5' })
  subalterno?: string;

  @FieldDefine({ description: 'cadastral category', required: false, example: 'A/2' })
  categoriaCatastale?: string;

  @FieldDefine({
    description: 'cadastral income',
    type: 'float',
    min: 0,
    max: 1000000,
    required: false,
    example: 750.0,
  })
  renditaCatastale?: number;

  @FieldDefine({ description: 'number of occupants living in the unit', type: 'number', min: 0, required: false })
  occupantsCount?: number;
}

// --- Combined import payload ---

export class BulkCreateBuildingImportDto {
  @ArrayMaxSize(500)
  @FieldDefine({ description: 'units to create in the building', type: [BulkCreateUnitItemDto], required: false })
  units?: BulkCreateUnitItemDto[];

  @ArrayMaxSize(500)
  @FieldDefine({
    description: 'condomini to create and assign to units (file or existing)',
    type: [BulkCreateCondominoItemDto],
    required: false,
  })
  condomini?: BulkCreateCondominoItemDto[];

  @FieldDefine({ description: 'send invite email to created condomini', type: 'boolean', required: false })
  sendInvite?: boolean;
}

// --- Errors ---

export class BulkCreateBuildingImportErrorDto {
  @FieldDefine({ description: 'sheet that produced the error', values: ['unit', 'condomino', 'global'] as const })
  scope: 'unit' | 'condomino' | 'global';

  @FieldDefine({ description: 'zero-based row index in the originating sheet, -1 if global', type: 'number' })
  rowIndex: number;

  @FieldDefine({ description: 'unit number or condomino email if available', required: false })
  identifier?: string;

  @FieldDefine({ description: 'human-readable error message' })
  message: string;
}

// --- Response ---

export class BulkCreateBuildingImportResponseDto {
  @FieldDefine({ description: 'number of units created', type: 'number' })
  unitsCreated: number;

  @FieldDefine({ description: 'number of condomini created', type: 'number' })
  condominiCreated: number;

  @FieldDefine({ description: 'errors that prevented the import', type: [BulkCreateBuildingImportErrorDto] })
  errors: BulkCreateBuildingImportErrorDto[];
}
