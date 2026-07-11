import { FieldDefine } from '../../decorators';
import { RSVP_STATUSES, RsvpStatus } from '../../types/enums';

export class AttendanceEntryDto {
  @FieldDefine({ description: 'condomino id', format: 'uuid' })
  condominoId: string;

  @FieldDefine({ description: 'condomino name', example: 'Mario Bianchi' })
  condominoName: string;

  @FieldDefine({ description: 'rsvp status', values: RSVP_STATUSES })
  rsvpStatus: RsvpStatus;

  @FieldDefine({ description: 'actually present', type: 'boolean' })
  present: boolean;
}

export class AttendanceReportDto {
  @FieldDefine({ description: 'total confirmed via rsvp', type: 'number', example: 15 })
  totalConfirmed: number;

  @FieldDefine({ description: 'total actually present', type: 'number', example: 13 })
  totalPresent: number;

  @FieldDefine({ description: 'present without prior confirmation', type: 'number', example: 2 })
  surprises: number;

  @FieldDefine({ description: 'confirmed but absent', type: 'number', example: 4 })
  absentDespiteConfirm: number;

  @FieldDefine({ description: 'per-participant breakdown', type: [AttendanceEntryDto], required: false })
  entries?: AttendanceEntryDto[];
}
