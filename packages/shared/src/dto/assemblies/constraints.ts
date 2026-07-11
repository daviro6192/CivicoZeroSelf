import { FieldDefine } from '../../decorators';

export class AssemblyConstraintsDto {
  @FieldDefine({ description: 'minimum notice days required before assembly date', type: 'number', example: 5 })
  minNoticeDays: number;

  @FieldDefine({
    description: 'minimum allowed assembly date (today + minNoticeDays)',
    type: 'date',
    example: '2026-05-03',
  })
  minDate: string;

  @FieldDefine({ description: 'server current timestamp in iso format', example: '2026-04-28T10:12:00.000Z' })
  now: string;

  @FieldDefine({ description: 'iana timezone used by the server', example: 'Europe/Rome' })
  timezone: string;
}
