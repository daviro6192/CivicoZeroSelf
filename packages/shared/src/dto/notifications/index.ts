import { FieldDefine } from '../../decorators';
import { PaginatedQueryDto } from '../pagination';
import { NOTIFICATION_TYPES, NotificationType } from '../../types/enums';

// --- Response ---

export class NotificationResponseDto {
  @FieldDefine({ description: 'notification id', format: 'uuid' })
  id: string;

  @FieldDefine({ description: 'notification title', example: 'Nuova rata in scadenza' })
  title: string;

  @FieldDefine({ description: 'notification body', example: 'La rata Q1 2026 di 450,00 EUR scade il 31/03/2026' })
  body: string;

  @FieldDefine({ description: 'notification type', values: NOTIFICATION_TYPES })
  type: NotificationType;

  @FieldDefine({ description: 'timestamp', type: 'date' })
  date: string;

  @FieldDefine({ description: 'read status', type: 'boolean', example: false })
  read: boolean;

  @FieldDefine({
    description: 'deep link to related resource',
    required: false,
    example: '/studio/finance/rates/abc-123',
  })
  link?: string;
}

// --- Preferences ---

export class NotificationPreferencesDto {
  @FieldDefine({ description: 'notification type', values: NOTIFICATION_TYPES })
  notificationType: NotificationType;

  @FieldDefine({ description: 'in-app channel enabled', type: 'boolean', example: true })
  channelApp: boolean;

  @FieldDefine({ description: 'email channel enabled', type: 'boolean', example: true })
  channelEmail: boolean;

  @FieldDefine({ description: 'sms channel enabled (future)', type: 'boolean', example: false })
  channelSms: boolean;
}

// --- Query ---

export class ListNotificationsQueryDto extends PaginatedQueryDto {
  @FieldDefine({ description: 'filter by type', values: NOTIFICATION_TYPES, required: false })
  type?: NotificationType;

  @FieldDefine({ description: 'filter only unread', type: 'boolean', required: false })
  unreadOnly?: boolean;
}
