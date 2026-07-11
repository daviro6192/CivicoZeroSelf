import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import {
  BUILDING_ACCESS_REQUEST_STATUSES,
  BuildingAccessRequestStatus,
  TITOLI,
  Titolo,
  UNIT_TYPES,
  UnitType,
} from '../../types/enums';

// --- Public (no auth) ---

export class PublicBuildingInfoDto {
  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  name: string;

  @FieldDefine({ description: 'street address', example: 'Via Roma 15' })
  address: string;

  @FieldDefine({ description: 'city', example: 'Milano' })
  city: string;

  @FieldDefine({ description: 'postal code', example: '20100' })
  cap: string;
}

export class PendingIbanDto {
  @FieldDefine({ description: 'IBAN', minLength: 15, maxLength: 34 })
  iban: string;

  @FieldDefine({ description: 'optional label', required: false, maxLength: 60 })
  label?: string;
}

export class PublicCreateAccessRequestDto {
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

  @FieldDefine({
    description: 'unit/interno text label as known by the tenant',
    maxLength: 100,
    required: false,
    example: 'Scala A interno 5',
  })
  unitLabel?: string;

  @FieldDefine({ description: 'optional notes for the admin', maxLength: 500, required: false })
  notes?: string;

  @FieldDefine({
    description: 'IBANs declared by the requester (encrypted at rest on the condomino once approved)',
    type: [PendingIbanDto],
    required: false,
  })
  ibans?: PendingIbanDto[];
}

export class PublicCreateAccessRequestResponseDto {
  @FieldDefine({ description: 'whether the request was accepted', type: 'boolean' })
  success: boolean;
}

// --- Admin: QR generation ---

export class GenerateBuildingQrResponseDto {
  @FieldDefine({
    description: 'public url to embed in qr code',
    example: 'https://app.civicozero.com/richiesta-accesso/...',
  })
  url: string;

  @FieldDefine({ description: 'qr code as png data url', example: 'data:image/png;base64,...' })
  qrDataUrl: string;

  @FieldDefine({ description: 'token expiration date', type: 'date' })
  expiresAt: string;

  @FieldDefine({ description: 'current qr token version', type: 'number' })
  version: number;
}

// --- Admin: list / detail ---

export class AccessRequestResponseDto {
  @FieldDefine({ description: 'access request id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name (for display)' })
  buildingName: string;

  @FieldDefine({ description: 'request status', values: BUILDING_ACCESS_REQUEST_STATUSES })
  status: BuildingAccessRequestStatus;

  @FieldDefine({ description: 'first name' })
  firstName: string;

  @FieldDefine({ description: 'last name' })
  lastName: string;

  @FieldDefine({ description: 'email' })
  email: string;

  @FieldDefine({ description: 'phone (decrypted)', required: false })
  phone?: string;

  @FieldDefine({ description: 'fiscal code (decrypted)', required: false })
  codiceFiscale?: string;

  @FieldDefine({ description: 'unit label as compiled by the tenant', required: false })
  unitLabel?: string;

  @FieldDefine({ description: 'notes', required: false })
  notes?: string;

  @FieldDefine({ description: 'date the request was processed', type: 'date', required: false })
  processedAt?: string;

  @FieldDefine({ description: 'name of the user who processed the request', required: false })
  processedByName?: string;

  @FieldDefine({ description: 'rejection reason', required: false })
  rejectionReason?: string;

  @FieldDefine({ description: 'id of the condomino created on approval', format: 'uuid', required: false })
  createdCondominoId?: string;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

export class ListAccessRequestsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by status', values: BUILDING_ACCESS_REQUEST_STATUSES, required: false })
  status?: BuildingAccessRequestStatus;
}

// --- Admin: approve ---

export class ApproveAccessRequestNewUnitDto {
  @FieldDefine({ description: 'unit number', maxLength: 20, example: '5A' })
  number: string;

  @FieldDefine({ description: 'floor', type: 'number', example: 2 })
  floor: number;

  @FieldDefine({ description: 'unit type', values: UNIT_TYPES })
  type: UnitType;

  @FieldDefine({ description: 'square meters', type: 'float', example: 95.5 })
  sqm: number;

  @FieldDefine({ description: 'thousandths', type: 'float', example: 50.0 })
  millesimi: number;
}

export class ApproveAccessRequestDto {
  @FieldDefine({
    description: 'existing unit id to assign the new condomino to',
    format: 'uuid',
    required: false,
  })
  unitId?: string;

  @FieldDefine({ description: 'data for a new unit to create', type: ApproveAccessRequestNewUnitDto, required: false })
  newUnit?: ApproveAccessRequestNewUnitDto;

  @FieldDefine({ description: 'ownership title on the assigned unit', values: TITOLI, required: false })
  titolo?: Titolo;
}

// --- Admin: reject ---

export class RejectAccessRequestDto {
  @FieldDefine({ description: 'reason for rejection', maxLength: 500, required: false })
  reason?: string;

  @FieldDefine({ description: 'send email to the requester with the reason', type: 'boolean', required: false })
  notifyRequester?: boolean;
}
