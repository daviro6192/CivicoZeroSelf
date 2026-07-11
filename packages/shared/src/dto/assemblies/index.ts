import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import {
  ASSEMBLY_TYPES,
  AssemblyType,
  ASSEMBLY_STATUSES,
  AssemblyStatus,
  CONVOCATION_TYPES,
  ConvocationType,
  RSVP_STATUSES,
  RsvpStatus,
} from '../../types/enums';

export {
  AssemblyAttachmentResponseDto,
  AttachAssemblyDocumentDto,
  UpdateAssemblyAttachmentDto,
  ListAssemblyAttachmentsQueryDto,
} from './attachments';
export { AssemblyConstraintsDto } from './constraints';
export { AttendanceEntryDto, AttendanceReportDto } from './attendance';
export { CreateAgendaItemDto, UpdateAgendaItemDto, AgendaItemResponseDto, SuggestedAgendaItemDto } from './agenda';
export { CreateResolutionDto, UpdateResolutionDto, ResolutionResponseDto } from './resolutions';

import { AgendaItemResponseDto } from './agenda';
import { ResolutionResponseDto } from './resolutions';

// --- Create Assembly ---

export class CreateAssemblyDto {
  @FieldDefine({
    description: 'assembly title',
    minLength: 5,
    maxLength: 200,
    example: 'Assemblea ordinaria annuale 2026',
  })
  title: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'assembly type', values: ASSEMBLY_TYPES })
  type: AssemblyType;

  @FieldDefine({ description: 'assembly date', type: 'date', example: '2026-05-15' })
  date: string;

  @FieldDefine({ description: 'start time', example: '18:00' })
  time: string;

  @FieldDefine({ description: 'end time', example: '20:00', required: false })
  endTime?: string;

  @FieldDefine({ description: 'meeting location', example: 'Sala condominiale, piano terra' })
  location: string;

  @FieldDefine({ description: 'first call datetime', type: 'date', required: false })
  firstCall?: string;

  @FieldDefine({ description: 'second call datetime', type: 'date', required: false })
  secondCall?: string;

  @FieldDefine({ description: 'linked annual report id', format: 'uuid', required: false })
  annualReportId?: string;
}

// --- Participant (defined before AssemblyResponseDto) ---

export class ParticipantResponseDto {
  @FieldDefine({ description: 'participant record id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'assembly id', format: 'uuid' })
  assemblyId: string;

  @FieldDefine({ description: 'condomino id', format: 'uuid' })
  condominoId: string;

  @FieldDefine({ description: 'condomino display name', example: 'Mario Bianchi' })
  condominoName: string;

  @FieldDefine({ description: 'millesimi of this participant', type: 'float', example: 45.5 })
  millesimi: number;

  @FieldDefine({ description: 'physically present', type: 'boolean', example: true })
  present: boolean;

  @FieldDefine({ description: 'delegated to condomino id', format: 'uuid', required: false })
  delegation?: string;

  @FieldDefine({ description: 'delegated to condomino display name', required: false })
  delegationName?: string;

  @FieldDefine({ description: 'rsvp status from condomino', values: RSVP_STATUSES })
  rsvpStatus: RsvpStatus;
}

// --- Assembly Response ---

export class AssemblyResponseDto {
  @FieldDefine({ description: 'assembly id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'title', example: 'Assemblea ordinaria annuale 2026' })
  title: string;

  @FieldDefine({ description: 'building id', format: 'uuid' })
  buildingId: string;

  @FieldDefine({ description: 'building name', example: 'Condominio Aurora' })
  buildingName: string;

  @FieldDefine({ description: 'assembly type', values: ASSEMBLY_TYPES })
  type: AssemblyType;

  @FieldDefine({ description: 'current status', values: ASSEMBLY_STATUSES })
  status: AssemblyStatus;

  @FieldDefine({ description: 'assembly date', type: 'date' })
  date: string;

  @FieldDefine({ description: 'start time', example: '18:00' })
  time: string;

  @FieldDefine({ description: 'end time', example: '20:00', required: false })
  endTime?: string;

  @FieldDefine({ description: 'meeting location', example: 'Sala condominiale, piano terra' })
  location: string;

  @FieldDefine({ description: 'first call datetime', type: 'date', required: false })
  firstCall?: string;

  @FieldDefine({ description: 'second call datetime', type: 'date', required: false })
  secondCall?: string;

  @FieldDefine({ description: 'convocation type', values: CONVOCATION_TYPES, required: false })
  convocation?: ConvocationType;

  @FieldDefine({ description: 'convocation send date', type: 'date', required: false })
  convocationDate?: string;

  @FieldDefine({ description: 'actual date the assembly was held (set at appello)', type: 'date', required: false })
  heldDate?: string;

  @FieldDefine({ description: 'datetime the minutes were officially sent to condomini', type: 'date', required: false })
  minutesSentAt?: string;

  @FieldDefine({ description: 'total millesimi of the building', type: 'float', example: 1000 })
  totalMillesimi: number;

  @FieldDefine({ description: 'millesimi of present participants', type: 'float', example: 620 })
  presentMillesimi: number;

  @FieldDefine({ description: 'quorum millesimi required', type: 'float', example: 500 })
  quorumRequired: number;

  @FieldDefine({ description: 'whether quorum was reached', type: 'boolean', example: true })
  quorumReached: boolean;

  @FieldDefine({
    description: 'estimated millesimi present based on rsvp confirmed (only when status is convocata)',
    type: 'float',
    required: false,
    example: 620,
  })
  estimatedPresentMillesimi?: number;

  @FieldDefine({
    description: 'estimated head count based on rsvp confirmed (only when status is convocata)',
    type: 'number',
    required: false,
    example: 8,
  })
  estimatedPresentHeads?: number;

  @FieldDefine({ description: 'president participant id', format: 'uuid', required: false })
  presidentId?: string;

  @FieldDefine({ description: 'secretary participant id', format: 'uuid', required: false })
  secretaryId?: string;

  @FieldDefine({ description: 'linked annual report id', format: 'uuid', required: false })
  annualReportId?: string;

  @FieldDefine({ description: 'agenda items', type: [AgendaItemResponseDto], required: false })
  agendaItems?: AgendaItemResponseDto[];

  @FieldDefine({ description: 'participants', type: [ParticipantResponseDto], required: false })
  participants?: ParticipantResponseDto[];

  @FieldDefine({ description: 'resolutions', type: [ResolutionResponseDto], required: false })
  resolutions?: ResolutionResponseDto[];

  @FieldDefine({ description: 'total participants count', type: 'number', required: false, example: 6 })
  participantsCount?: number;

  @FieldDefine({ description: 'creation date', type: 'date' })
  createdAt: string;
}

// --- RSVP ---

export class RsvpDto {
  @FieldDefine({ description: 'rsvp response', values: RSVP_STATUSES })
  status: RsvpStatus;

  @FieldDefine({ description: 'delegate to another condomino id', format: 'uuid', required: false })
  delegateTo?: string;
}

// --- Update Assembly ---

export class UpdateAssemblyDto {
  @FieldDefine({ description: 'assembly title', minLength: 5, maxLength: 200, required: false })
  title?: string;

  @FieldDefine({ description: 'assembly date', type: 'date', required: false })
  date?: string;

  @FieldDefine({ description: 'start time', required: false })
  time?: string;

  @FieldDefine({ description: 'end time', required: false })
  endTime?: string;

  @FieldDefine({ description: 'meeting location', required: false })
  location?: string;

  @FieldDefine({ description: 'first call datetime, null to clear', type: 'date', required: false })
  firstCall?: string | null;

  @FieldDefine({ description: 'second call datetime, null to clear', type: 'date', required: false })
  secondCall?: string | null;
}

// --- Start Assembly ---

export class StartAssemblyDto {
  @FieldDefine({
    description: 'optional convocation override; when omitted the server picks based on first/second call times',
    values: CONVOCATION_TYPES,
    required: false,
    example: 'first',
  })
  convocation?: ConvocationType;

  @FieldDefine({
    description: 'actual date the assembly is held; defaults to today when omitted',
    type: 'date',
    required: false,
    example: '2026-07-01',
  })
  heldDate?: string;
}

// --- Update Participant ---

export class UpdateParticipantDto {
  @FieldDefine({ description: 'physically present', type: 'boolean', required: false })
  present?: boolean;

  @FieldDefine({ description: 'delegated to another condomino id, null to remove', format: 'uuid', required: false })
  delegateTo?: string | null;
}

// --- Bulk Presence ---

export class BulkPresenceItemDto {
  @FieldDefine({ description: 'participant id', format: 'uuid' })
  participantId: string;

  @FieldDefine({ description: 'physical presence flag', type: 'boolean' })
  present: boolean;
}

export class BulkPresenceUpdateDto {
  @FieldDefine({
    description: 'list of participant presence updates to apply atomically',
    type: [BulkPresenceItemDto],
  })
  updates: BulkPresenceItemDto[];
}

// --- Update Presidency ---

export class UpdatePresidencyDto {
  @FieldDefine({ description: 'president condomino id, null to clear', format: 'uuid', required: false })
  presidentId?: string | null;

  @FieldDefine({ description: 'secretary condomino id, null to clear', format: 'uuid', required: false })
  secretaryId?: string | null;
}

// --- Generate Documents ---

export class GenerateConvocationDto {
  @FieldDefine({ description: 'custom additional text for convocation', maxLength: 3000, required: false })
  customText?: string;
}

export class GenerateMinutesDto {
  @FieldDefine({ description: 'custom additional text for minutes', maxLength: 3000, required: false })
  customText?: string;

  @FieldDefine({ description: 'include the resolutions list in the email body', type: 'boolean', required: false })
  includeResolutions?: boolean;
}

// --- Query ---

export class ListAssembliesQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by building id', format: 'uuid', required: false })
  buildingId?: string;

  @FieldDefine({ description: 'filter by status', values: ASSEMBLY_STATUSES, required: false })
  status?: AssemblyStatus;

  @FieldDefine({
    description:
      'filter by status bucket: upcoming maps to [convocata, in_corso], past maps to [conclusa, deserta, annullata]',
    values: ['upcoming', 'past'],
    required: false,
  })
  bucket?: 'upcoming' | 'past';

  @FieldDefine({ description: 'filter by type', values: ASSEMBLY_TYPES, required: false })
  type?: AssemblyType;
}
