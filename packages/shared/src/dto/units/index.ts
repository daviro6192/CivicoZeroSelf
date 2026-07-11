import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { UNIT_TYPES, UnitType, TITOLI, Titolo } from '../../types/enums';

// --- Inline condomino (used when adding a brand-new condomino while assigning) ---

export class CreateCondominoInlineDto {
  @FieldDefine({ description: 'first name', example: 'Luigi' })
  firstName: string;

  @FieldDefine({ description: 'last name', example: 'Bianchi' })
  lastName: string;

  @FieldDefine({ description: 'email', format: 'email', example: 'luigi.bianchi@email.it' })
  email: string;

  @FieldDefine({ description: 'phone', format: 'phone', required: false })
  phone?: string;

  @FieldDefine({ description: 'fiscal code', format: 'cf', required: false })
  codiceFiscale?: string;
}

// --- Per-titolare entry on create ---

export class CreateUnitCondominoEntryDto {
  @FieldDefine({ description: 'existing condomino id', format: 'uuid', required: false })
  condominoId?: string;

  @FieldDefine({ description: 'inline new condomino data', type: CreateCondominoInlineDto, required: false })
  newCondomino?: CreateCondominoInlineDto;

  @FieldDefine({ description: 'role on this unit', values: TITOLI })
  titolo: Titolo;

  @FieldDefine({ description: 'main account of the titolo group on this unit', type: 'boolean', required: false })
  isMain?: boolean;
}

// --- Create ---

export class CreateUnitDto {
  @FieldDefine({ description: 'floor number', type: 'number', min: -5, max: 100, example: 3 })
  floor: number;

  @FieldDefine({ description: 'unit number or label', example: '12A' })
  number: string;

  @FieldDefine({ description: 'unit type', values: UNIT_TYPES })
  type: UnitType;

  @FieldDefine({ description: 'surface area in square meters', type: 'float', min: 1, example: 85.5 })
  sqm: number;

  @FieldDefine({ description: 'millesimi share', type: 'float', min: 0, max: 1000, example: 45.5 })
  millesimi: number;

  @FieldDefine({ description: 'optional initial titolari', type: [CreateUnitCondominoEntryDto], required: false })
  condomini?: CreateUnitCondominoEntryDto[];

  @FieldDefine({ description: 'cadastral sheet number', required: false, example: '125' })
  foglio?: string;

  @FieldDefine({ description: 'cadastral parcel number', required: false, example: '340' })
  particella?: string;

  @FieldDefine({ description: 'cadastral sub-unit number', required: false, example: '5' })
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

// --- Update ---

export class UpdateUnitDto {
  @FieldDefine({ description: 'floor number', type: 'number', min: -5, max: 100, required: false })
  floor?: number;

  @FieldDefine({ description: 'unit number or label', minLength: 1, maxLength: 50, required: false })
  number?: string;

  @FieldDefine({ description: 'unit type', values: UNIT_TYPES, required: false })
  type?: UnitType;

  @FieldDefine({ description: 'surface area in square meters', type: 'float', min: 1, required: false })
  sqm?: number;

  @FieldDefine({ description: 'millesimi share', type: 'float', min: 0, max: 1000, required: false })
  millesimi?: number;

  @FieldDefine({ description: 'resolution id that approved millesimi change', format: 'uuid', required: false })
  resolutionId?: string;

  @FieldDefine({ description: 'cadastral sheet number', required: false })
  foglio?: string;

  @FieldDefine({ description: 'cadastral parcel number', required: false })
  particella?: string;

  @FieldDefine({ description: 'cadastral sub-unit number', required: false })
  subalterno?: string;

  @FieldDefine({ description: 'cadastral category', required: false })
  categoriaCatastale?: string;

  @FieldDefine({ description: 'cadastral income', type: 'float', min: 0, max: 1000000, required: false })
  renditaCatastale?: number;

  @FieldDefine({ description: 'number of occupants living in the unit', type: 'number', min: 0, required: false })
  occupantsCount?: number;
}

// --- Granular titolare endpoints ---

export class AddUnitCondominoDto {
  @FieldDefine({ description: 'existing condomino id', format: 'uuid', required: false })
  condominoId?: string;

  @FieldDefine({ description: 'inline new condomino data', type: CreateCondominoInlineDto, required: false })
  newCondomino?: CreateCondominoInlineDto;

  @FieldDefine({ description: 'role on this unit', values: TITOLI })
  titolo: Titolo;

  @FieldDefine({ description: 'main account of the titolo group on this unit', type: 'boolean', required: false })
  isMain?: boolean;
}

export class UpdateUnitCondominoDto {
  @FieldDefine({ description: 'role on this unit', values: TITOLI, required: false })
  titolo?: Titolo;

  @FieldDefine({
    description: 'set as main account of the titolo group (the flag moves from the current main)',
    type: 'boolean',
    required: false,
  })
  isMain?: boolean;
}

// --- Transfer ---

export class TransferUnitDto {
  @FieldDefine({ description: 'transfer date (iso yyyy-mm-dd)', type: 'date', example: '2026-03-01' })
  transferDate: string;

  @FieldDefine({ description: 'existing condomino id to transfer ownership to', format: 'uuid', required: false })
  newCondominoId?: string;

  @FieldDefine({ description: 'inline new condomino data', type: CreateCondominoInlineDto, required: false })
  newCondomino?: CreateCondominoInlineDto;
}

export class UnitOwnershipHistoryItemDto {
  @FieldDefine({ description: 'history record id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'previous condomino id', format: 'uuid', required: false })
  oldCondominoId?: string | null;

  @FieldDefine({ description: 'previous condomino display name', required: false })
  oldCondominoName?: string | null;

  @FieldDefine({ description: 'new condomino id', format: 'uuid' })
  newCondominoId: string;

  @FieldDefine({ description: 'new condomino display name' })
  newCondominoName: string;

  @FieldDefine({ description: 'transfer date', type: 'date' })
  transferDate: string;

  @FieldDefine({ description: 'user id who performed the transfer', format: 'uuid' })
  performedBy: string;

  @FieldDefine({ description: 'creation timestamp', type: 'date' })
  createdAt: string;
}

// --- Response ---

export class UnitCondominoDto {
  @FieldDefine({ description: 'join row id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'condomino id', format: 'uuid' })
  condominoId: string;

  @FieldDefine({ description: 'condomino display name', example: 'Mario Bianchi' })
  condominoName: string;

  @FieldDefine({ description: 'role on this unit', values: TITOLI })
  titolo: Titolo;

  @FieldDefine({ description: 'main account of the titolo group on this unit', type: 'boolean' })
  isMain: boolean;
}

export class UnitResponseDto {
  @FieldDefine({ description: 'unit id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'floor number', type: 'number', example: 3 })
  floor: number;

  @FieldDefine({ description: 'unit number or label', example: '12A' })
  number: string;

  @FieldDefine({ description: 'unit type', values: UNIT_TYPES })
  type: UnitType;

  @FieldDefine({ description: 'surface area in sqm', type: 'float', example: 85.5 })
  sqm: number;

  @FieldDefine({ description: 'millesimi share', type: 'float', example: 45.5 })
  millesimi: number;

  @FieldDefine({ description: 'titolari assigned to this unit', type: [UnitCondominoDto] })
  condomini: UnitCondominoDto[];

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

  @FieldDefine({ description: 'number of occupants living in the unit', type: 'number', required: false })
  occupantsCount?: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Query ---

export class ListUnitsQueryDto extends PaginatedQueryDto {
  @FieldDefine({
    description: 'filter by building id',
    format: 'uuid',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  buildingId: string;

  @FieldDefine({ description: 'filter by unit type', values: UNIT_TYPES, required: false })
  type?: UnitType;

  @FieldDefine({ description: 'filter by floor number', type: 'number', required: false })
  floor?: number;
}

// --- Bulk import from file (csv/xlsx) ---

export class UnitsImportRowErrorDto {
  @FieldDefine({
    description: 'one-based row number in the uploaded file (header is row 1)',
    type: 'number',
    example: 4,
  })
  row: number;

  @FieldDefine({
    description: 'field that failed validation, when specific to one column',
    required: false,
    example: 'millesimi',
  })
  field?: string;

  @FieldDefine({ description: 'human-readable error message', example: 'valore numerico non valido' })
  message: string;
}

export class UnitsImportResponseDto {
  @FieldDefine({ description: 'number of units created', type: 'number', example: 12 })
  created: number;

  @FieldDefine({ description: 'number of rows skipped because of errors', type: 'number', example: 2 })
  skipped: number;

  @FieldDefine({ description: 'per-row validation errors', type: [UnitsImportRowErrorDto] })
  errors: UnitsImportRowErrorDto[];
}
