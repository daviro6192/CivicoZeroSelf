import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { HEATING_TYPES, HeatingType } from '../../types/enums';
import { sanitizeTextField } from '../../utils/sanitize';

// --- Create ---

export class CreateBuildingDto {
  @FieldDefine({
    description: 'building name',
    minLength: 2,
    maxLength: 100,
    transform: sanitizeTextField,
    example: 'Condominio Aurora',
  })
  name: string;

  @FieldDefine({ description: 'full street address', transform: sanitizeTextField, example: 'Via Roma 15' })
  address: string;

  @FieldDefine({ description: 'city', transform: sanitizeTextField, example: 'Milano' })
  city: string;

  @FieldDefine({ description: 'postal code', pattern: /^\d{5}$/, example: '20100' })
  cap: string;

  @FieldDefine({ description: 'province (2-letter italian code)', maxLength: 2, required: false, example: 'MI' })
  province?: string;

  @FieldDefine({ description: 'country (ISO 3166-1 alpha-2)', maxLength: 2, required: false, example: 'IT' })
  country?: string;

  @FieldDefine({ description: 'building fiscal code (p.iva)', format: 'piva', required: false, example: '97001230581' })
  cf?: string;

  @FieldDefine({
    description: 'building iban',
    format: 'iban',
    required: false,
    example: 'IT60X0542811101000000123456',
  })
  iban?: string;

  @FieldDefine({ description: 'number of floors', type: 'number', min: 1, max: 100, example: 5 })
  floors: number;

  @FieldDefine({ description: 'total number of units', type: 'number', min: 1, example: 20 })
  unitsCount: number;

  @FieldDefine({ description: 'has elevator', type: 'boolean', example: true })
  elevator: boolean;

  @FieldDefine({ description: 'heating type', values: HEATING_TYPES })
  heating: HeatingType;

  @FieldDefine({
    description: 'year the building was constructed',
    type: 'number',
    min: 1800,
    max: 2100,
    required: false,
    example: 1985,
  })
  yearBuilt?: number;

  @FieldDefine({
    description: 'fiscal year start month (1=jan, 7=jul, etc.)',
    type: 'number',
    min: 1,
    max: 12,
    required: false,
    example: 1,
  })
  fiscalYearStartMonth?: number;

  @FieldDefine({
    description: 'late interest rate percentage per year',
    type: 'float',
    min: 0,
    max: 100,
    required: false,
    example: 2.0,
  })
  lateInterestRate?: number;
}

// --- Update ---

export class UpdateBuildingDto {
  @FieldDefine({
    description: 'building name',
    minLength: 2,
    maxLength: 100,
    transform: sanitizeTextField,
    required: false,
    example: 'Condominio Aurora',
  })
  name?: string;

  @FieldDefine({
    description: 'full street address',
    transform: sanitizeTextField,
    required: false,
    example: 'Via Roma 15',
  })
  address?: string;

  @FieldDefine({ description: 'city', transform: sanitizeTextField, required: false, example: 'Milano' })
  city?: string;

  @FieldDefine({ description: 'postal code', pattern: /^\d{5}$/, required: false, example: '20100' })
  cap?: string;

  @FieldDefine({ description: 'province (2-letter italian code)', maxLength: 2, required: false, example: 'MI' })
  province?: string;

  @FieldDefine({ description: 'country (ISO 3166-1 alpha-2)', maxLength: 2, required: false, example: 'IT' })
  country?: string;

  @FieldDefine({ description: 'building fiscal code (p.iva)', format: 'piva', required: false })
  cf?: string;

  @FieldDefine({ description: 'building iban', format: 'iban', required: false })
  iban?: string;

  @FieldDefine({ description: 'number of floors', type: 'number', min: 1, max: 100, required: false })
  floors?: number;

  @FieldDefine({ description: 'total number of units', type: 'number', min: 1, required: false })
  unitsCount?: number;

  @FieldDefine({ description: 'has elevator', type: 'boolean', required: false })
  elevator?: boolean;

  @FieldDefine({ description: 'heating type', values: HEATING_TYPES, required: false })
  heating?: HeatingType;

  @FieldDefine({
    description: 'year the building was constructed',
    type: 'number',
    min: 1800,
    max: 2100,
    required: false,
  })
  yearBuilt?: number;

  @FieldDefine({ description: 'fiscal year start month (1-12)', type: 'number', min: 1, max: 12, required: false })
  fiscalYearStartMonth?: number;

  @FieldDefine({
    description: 'late interest rate percentage per year',
    type: 'float',
    min: 0,
    max: 100,
    required: false,
  })
  lateInterestRate?: number;

  @FieldDefine({ description: 'CCIAA telematic deposit date, empty to clear', type: 'date', required: false })
  cciaaDepositDate?: string;

  @FieldDefine({ description: 'CCIAA telematic deposit outcome', maxLength: 200, required: false })
  cciaaDepositOutcome?: string;

  @FieldDefine({ description: 'dedicated bank account exclusivity verified', type: 'boolean', required: false })
  dedicatedAccountVerified?: boolean;
}

// --- Response ---

export class BuildingResponseDto {
  @FieldDefine({ description: 'building id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  name: string;

  @FieldDefine({ description: 'full street address', example: 'Via Roma 15' })
  address: string;

  @FieldDefine({ description: 'city', example: 'Milano' })
  city: string;

  @FieldDefine({ description: 'postal code', example: '20100' })
  cap: string;

  @FieldDefine({ description: 'province (2-letter italian code)', required: false, example: 'MI' })
  province?: string | null;

  @FieldDefine({ description: 'country (ISO 3166-1 alpha-2)', example: 'IT' })
  country: string;

  @FieldDefine({ description: 'building fiscal code', required: false })
  cf: string | null;

  @FieldDefine({ description: 'building iban', required: false })
  iban: string | null;

  @FieldDefine({ description: 'number of floors', type: 'number', example: 5 })
  floors: number;

  @FieldDefine({ description: 'total number of units', type: 'number', example: 20 })
  unitsCount: number;

  @FieldDefine({ description: 'has elevator', type: 'boolean', example: true })
  elevator: boolean;

  @FieldDefine({ description: 'heating type', values: HEATING_TYPES })
  heating: HeatingType;

  @FieldDefine({ description: 'year built', type: 'number', required: false, example: 1985 })
  yearBuilt?: number;

  @FieldDefine({ description: 'fiscal year start month', type: 'number', example: 1 })
  fiscalYearStartMonth: number;

  @FieldDefine({ description: 'late interest rate per year', type: 'float', example: 2.0 })
  lateInterestRate: number;

  @FieldDefine({ description: 'revisore obbligatorio (auto when distinct units exceed 20)', type: 'boolean' })
  revisoreObbligatorio: boolean;

  @FieldDefine({ description: 'CCIAA telematic deposit date', type: 'date', required: false })
  cciaaDepositDate?: string;

  @FieldDefine({ description: 'CCIAA telematic deposit outcome', required: false })
  cciaaDepositOutcome?: string;

  @FieldDefine({ description: 'dedicated bank account exclusivity verified', type: 'boolean' })
  dedicatedAccountVerified: boolean;

  @FieldDefine({ description: 'current cash balance', type: 'float', example: 15420.5 })
  balance: number;

  @FieldDefine({ description: 'reserve fund amount', type: 'float', example: 3200.0 })
  reserveFund: number;

  @FieldDefine({ description: 'total delinquency amount', type: 'float', example: 2350.0 })
  delinquencyTotal: number;

  @FieldDefine({ description: 'studio id', format: 'uuid' })
  studioId: string;

  @FieldDefine({ description: 'whether the building is active (false = archived)', type: 'boolean', example: true })
  isActive: boolean;

  @FieldDefine({
    description: 'count of new events (rates, tickets, maintenances) since current user last viewed this building',
    type: 'number',
    required: false,
    example: 3,
  })
  notificationCount?: number;

  @FieldDefine({
    description: 'actual number of unit records created (vs unitsCount declared capacity)',
    type: 'number',
    required: false,
    example: 12,
  })
  actualUnitsCount?: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;

  @FieldDefine({ description: 'last update date', type: 'date' })
  updatedAt: string;
}

// --- Query ---

export const BUILDING_STATUSES = ['active', 'archived'] as const;
export type BuildingStatus = (typeof BUILDING_STATUSES)[number];

export class ListBuildingsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by city', required: false, example: 'Milano' })
  city?: string;

  @FieldDefine({
    description: 'filter by archive status (default active)',
    values: BUILDING_STATUSES,
    required: false,
    example: 'active',
  })
  status?: BuildingStatus;
}

export {
  BulkCreateUnitItemDto,
  BulkCreateBuildingImportDto,
  BulkCreateBuildingImportErrorDto,
  BulkCreateBuildingImportResponseDto,
} from './bulk-import';
