import { ArrayMaxSize } from 'class-validator';
import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { TITOLI, Titolo, UNIT_TYPES, UnitType, SHARING_METHODS, SharingMethod } from '../../types/enums';

// --- IBAN ---

export class CondominoIbanInputDto {
  @FieldDefine({ description: 'IBAN value (will be encrypted at rest)', minLength: 15, maxLength: 34 })
  iban: string;

  @FieldDefine({ description: 'optional label (e.g. main account)', required: false, maxLength: 60 })
  label?: string;
}

export class CondominoIbanDto {
  @FieldDefine({ description: 'iban entry id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'IBAN value' })
  iban: string;

  @FieldDefine({ description: 'optional label', required: false })
  label?: string;
}

// --- Create ---

export class CreateCondominoDto {
  @FieldDefine({ description: 'first name', minLength: 2, maxLength: 50, example: 'Mario' })
  firstName: string;

  @FieldDefine({ description: 'last name', minLength: 2, maxLength: 50, example: 'Bianchi' })
  lastName: string;

  @FieldDefine({ description: 'email address', format: 'email', example: 'mario.bianchi@email.it' })
  email: string;

  @FieldDefine({ description: 'phone number', format: 'phone', required: false, example: '+39 333 1234567' })
  phone?: string;

  @FieldDefine({ description: 'fiscal code', format: 'cf', required: false, example: 'BNCMRA80A01F205X' })
  codiceFiscale?: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({
    description: 'unit id (optional: can be assigned later, but condomino without unit cannot access connect)',
    format: 'uuid',
    required: false,
  })
  unitId?: string;

  @FieldDefine({ description: 'date of birth', type: 'date', required: false, example: '1980-01-15' })
  dateOfBirth?: string;

  @FieldDefine({ description: 'place of birth', required: false, example: 'Milano' })
  placeOfBirth?: string;

  @FieldDefine({ description: 'residence address', required: false, example: 'Via Roma 15, 20100 Milano' })
  residenza?: string;

  @FieldDefine({ description: 'ownership title for the assigned unit', values: TITOLI, required: false })
  titolo?: Titolo;

  @FieldDefine({
    description: 'main account of the titolo group on the assigned unit',
    type: 'boolean',
    required: false,
  })
  isMain?: boolean;

  @FieldDefine({ description: 'preferred sharing method for documents', values: SHARING_METHODS, required: false })
  sharingMethod?: SharingMethod;

  @FieldDefine({ description: 'send invite email on creation', type: 'boolean', required: false, example: true })
  sendInvite?: boolean;

  @FieldDefine({
    description: 'IBANs of the condomino with optional label',
    type: [CondominoIbanInputDto],
    required: false,
  })
  ibans?: CondominoIbanInputDto[];
}

// --- Per-unit assignment ---

export class CondominoUnitAssignmentDto {
  @FieldDefine({ description: 'unit id', format: 'uuid' })
  unitId: string;

  @FieldDefine({ description: 'role on this unit', values: TITOLI })
  titolo: Titolo;

  @FieldDefine({ description: 'main account of the titolo group on this unit', type: 'boolean', required: false })
  isMain?: boolean;
}

// --- Update ---

export class UpdateCondominoDto {
  @FieldDefine({ description: 'first name', minLength: 2, maxLength: 50, required: false })
  firstName?: string;

  @FieldDefine({ description: 'last name', minLength: 2, maxLength: 50, required: false })
  lastName?: string;

  @FieldDefine({ description: 'email address (also used for login)', format: 'email', required: false })
  email?: string;

  @FieldDefine({ description: 'phone number', format: 'phone', required: false })
  phone?: string;

  @FieldDefine({ description: 'fiscal code', format: 'cf', required: false })
  codiceFiscale?: string;

  @FieldDefine({ description: 'date of birth', type: 'date', required: false })
  dateOfBirth?: string;

  @FieldDefine({ description: 'place of birth', required: false })
  placeOfBirth?: string;

  @FieldDefine({ description: 'residence address', required: false })
  residenza?: string;

  @FieldDefine({ description: 'reassign to another building', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'unit assignments to apply', type: [CondominoUnitAssignmentDto], required: false })
  unitAssignments?: CondominoUnitAssignmentDto[];

  @FieldDefine({ description: 'preferred sharing method for documents', values: SHARING_METHODS, required: false })
  sharingMethod?: SharingMethod;

  @FieldDefine({
    description: 'replace condomino IBANs with this list',
    type: [CondominoIbanInputDto],
    required: false,
  })
  ibans?: CondominoIbanInputDto[];
}

// --- Per-unit response item ---

export class CondominoUnitDto {
  @FieldDefine({ description: 'unit id', format: 'uuid' })
  unitId: string;

  @FieldDefine({ description: 'unit label', example: '12A' })
  unitNumber: string;

  @FieldDefine({ description: 'floor number', type: 'number', example: 3 })
  floor: number;

  @FieldDefine({ description: 'surface in sqm', type: 'float', example: 85.5 })
  sqm: number;

  @FieldDefine({ description: 'unit type', values: UNIT_TYPES })
  type: UnitType;

  @FieldDefine({ description: 'millesimi share', type: 'float', example: 45.5 })
  millesimi: number;

  @FieldDefine({ description: 'role on this unit', values: TITOLI })
  titolo: Titolo;

  @FieldDefine({ description: 'main account of the titolo group on this unit', type: 'boolean' })
  isMain: boolean;

  @FieldDefine({ description: 'cadastral sheet', required: false })
  foglio?: string;

  @FieldDefine({ description: 'cadastral parcel', required: false })
  particella?: string;

  @FieldDefine({ description: 'cadastral sub-unit', required: false })
  subalterno?: string;

  @FieldDefine({ description: 'cadastral category', required: false })
  categoriaCatastale?: string;

  @FieldDefine({ description: 'cadastral income', type: 'float', min: 0, max: 1000000, required: false })
  renditaCatastale?: number;
}

// --- Response (detail) ---

export class CondominoResponseDto {
  @FieldDefine({ description: 'condomino user id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'first name', example: 'Mario' })
  firstName: string;

  @FieldDefine({ description: 'last name', example: 'Bianchi' })
  lastName: string;

  @FieldDefine({ description: 'email address', format: 'email', example: 'mario.bianchi@email.it' })
  email: string;

  @FieldDefine({ description: 'phone number', required: false, example: '+39 333 1234567' })
  phone?: string;

  @FieldDefine({ description: 'fiscal code', required: false, example: 'BNCMRA80A01F205X' })
  codiceFiscale?: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  buildingName: string;

  @FieldDefine({ description: 'units assigned to this condomino with their titoli', type: [CondominoUnitDto] })
  units: CondominoUnitDto[];

  @FieldDefine({ description: 'date of birth', required: false })
  dateOfBirth?: string;

  @FieldDefine({ description: 'place of birth', required: false })
  placeOfBirth?: string;

  @FieldDefine({ description: 'residence address', required: false })
  residenza?: string;

  @FieldDefine({ description: 'account is active', type: 'boolean', example: true })
  isActive: boolean;

  @FieldDefine({ description: 'preferred sharing method for documents', values: SHARING_METHODS })
  sharingMethod: SharingMethod;

  @FieldDefine({ description: 'total unpaid rates', type: 'float', example: 450.0 })
  totalUnpaid: number;

  @FieldDefine({ description: 'IBANs of the condomino with optional label', type: [CondominoIbanDto] })
  ibans: CondominoIbanDto[];

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- Bulk Create ---

export class BulkCreateCondominoItemDto {
  @FieldDefine({ description: 'first name', minLength: 2, maxLength: 50, example: 'Mario' })
  firstName: string;

  @FieldDefine({ description: 'last name', minLength: 2, maxLength: 50, example: 'Bianchi' })
  lastName: string;

  @FieldDefine({ description: 'email address', format: 'email', example: 'mario.bianchi@email.it' })
  email: string;

  @FieldDefine({ description: 'phone number', required: false, example: '+39 333 1234567' })
  phone?: string;

  @FieldDefine({ description: 'fiscal code', required: false, example: 'BNCMRA80A01F205X' })
  codiceFiscale?: string;

  @FieldDefine({
    description:
      'target unit number inside the building (optional: condomini without unit are created as not-assigned and cannot access connect)',
    example: '12A',
    required: false,
  })
  unitNumber?: string;

  @FieldDefine({ description: 'role on the assigned unit', values: TITOLI, required: false })
  titolo?: Titolo;

  @FieldDefine({
    description: 'main owner of the assigned unit (only for proprietario/comproprietario)',
    type: 'boolean',
    required: false,
  })
  mainOwner?: boolean;

  @FieldDefine({
    description: 'main tenant of the assigned unit (only for affittuario/comodatario)',
    type: 'boolean',
    required: false,
  })
  mainTenant?: boolean;

  @FieldDefine({ description: 'preferred sharing method for documents', values: SHARING_METHODS, required: false })
  sharingMethod?: SharingMethod;
}

export class BulkCreateCondominoDto {
  @FieldDefine({ description: 'building id common to all items', format: 'uuid' })
  buildingId: string;

  @ArrayMaxSize(500)
  @FieldDefine({ description: 'list of condomino items to create', type: [BulkCreateCondominoItemDto] })
  items: BulkCreateCondominoItemDto[];

  @FieldDefine({ description: 'send invite email to all created condomini', type: 'boolean', required: false })
  sendInvite?: boolean;
}

export class BulkCreateCondominoErrorDto {
  @FieldDefine({ description: 'zero-based row index', type: 'number', example: 2 })
  rowIndex: number;

  @FieldDefine({ description: 'email of the offending row if available', required: false })
  email?: string;

  @FieldDefine({ description: 'human-readable error message' })
  message: string;
}

export class BulkCreateCondominoResponseDto {
  @FieldDefine({ description: 'total number of items processed', type: 'number' })
  totalProcessed: number;

  @FieldDefine({ description: 'number of condomini successfully created', type: 'number' })
  totalCreated: number;

  @FieldDefine({ description: 'validation or creation errors per row', type: [BulkCreateCondominoErrorDto] })
  errors: BulkCreateCondominoErrorDto[];
}

// --- Summary (for lists, no sensitive data) ---

export class CondominoUnitSummaryDto {
  @FieldDefine({ description: 'unit label', example: '12A' })
  unitNumber: string;

  @FieldDefine({ description: 'floor number', type: 'number', example: 3 })
  floor: number;

  @FieldDefine({ description: 'millesimi share', type: 'float', example: 45.5 })
  millesimi: number;

  @FieldDefine({ description: 'role on this unit', values: TITOLI })
  titolo: Titolo;

  @FieldDefine({ description: 'main account of the titolo group on this unit', type: 'boolean' })
  isMain: boolean;
}

export class CondominoSummaryDto {
  @FieldDefine({ description: 'condomino user id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'first name', example: 'Mario' })
  firstName: string;

  @FieldDefine({ description: 'last name', example: 'Bianchi' })
  lastName: string;

  @FieldDefine({ description: 'email', format: 'email', example: 'mario.bianchi@email.it' })
  email: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  buildingName: string;

  @FieldDefine({ description: 'units assigned to this condomino', type: [CondominoUnitSummaryDto] })
  units: CondominoUnitSummaryDto[];

  @FieldDefine({ description: 'phone number', required: false })
  phone?: string;

  @FieldDefine({ description: 'delinquency status indicator', type: 'boolean', example: false })
  isDelinquent: boolean;

  @FieldDefine({ description: 'account is active', type: 'boolean', example: true })
  isActive: boolean;

  @FieldDefine({ description: 'preferred sharing method for documents', values: SHARING_METHODS })
  sharingMethod: SharingMethod;

  @FieldDefine({
    description: 'true when condomino has at least one unit assigned (otherwise cannot access connect)',
    type: 'boolean',
    example: true,
  })
  hasUnit: boolean;
}

// --- Query ---

export class ListCondominiQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter only delinquent', type: 'boolean', required: false })
  delinquent?: boolean;
}

// --- Invite ---

export class InviteCondominoDto {
  @FieldDefine({ description: 'send invite via email', type: 'boolean', example: true })
  sendEmail: boolean;

  @FieldDefine({ description: 'generate qr code activation link', type: 'boolean', required: false, example: false })
  generateQr?: boolean;
}
