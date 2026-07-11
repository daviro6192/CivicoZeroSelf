import type { ConsentRecordDto, CookieConsentDto } from '@civicozero/shared/dto/gdpr';

export const consentRecords: ConsentRecordDto[] = [
  {
    id: 'cr1',
    consentType: 'privacy_policy',
    granted: true,
    policyVersion: '2.1',
    ipAddress: '93.41.128.45',
    userAgent: 'Chrome 122, Windows 11',
    createdAt: '2026-01-20T09:30:00Z',
  },
  {
    id: 'cr2',
    consentType: 'terms_of_service',
    granted: true,
    policyVersion: '1.4',
    ipAddress: '93.41.128.45',
    userAgent: 'Chrome 122, Windows 11',
    createdAt: '2026-01-20T09:30:00Z',
  },
  {
    id: 'cr3',
    consentType: 'marketing_email',
    granted: true,
    policyVersion: '1.0',
    ipAddress: '93.41.128.45',
    userAgent: 'Chrome 122, Windows 11',
    createdAt: '2026-01-20T09:31:00Z',
  },
  {
    id: 'cr4',
    consentType: 'marketing_email',
    granted: false,
    policyVersion: '1.0',
    ipAddress: '151.38.22.100',
    userAgent: 'Safari 17, macOS Sonoma',
    createdAt: '2026-02-14T16:45:00Z',
  },
  {
    id: 'cr5',
    consentType: 'analytics',
    granted: true,
    policyVersion: '1.2',
    ipAddress: '79.25.88.201',
    userAgent: 'Firefox 124, Ubuntu',
    createdAt: '2026-03-01T11:00:00Z',
  },
  {
    id: 'cr6',
    consentType: 'data_processing',
    granted: true,
    policyVersion: '2.1',
    ipAddress: '185.90.44.12',
    userAgent: 'Chrome 123, Android 14',
    createdAt: '2026-03-10T08:20:00Z',
  },
  {
    id: 'cr7',
    consentType: 'privacy_policy',
    granted: true,
    policyVersion: '2.1',
    ipAddress: '151.38.22.100',
    userAgent: 'Safari 17, macOS Sonoma',
    createdAt: '2026-02-14T16:44:00Z',
  },
];

export const cookiePreferences: CookieConsentDto = {
  necessary: true,
  analytics: true,
  functional: true,
  marketing: false,
};
