import * as React from 'react';
import { SecurityAlert } from '../../../api/src/email/templates/gdpr/security-alert';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <SecurityAlert
      eventType="Accesso da nuovo dispositivo"
      eventAt="27 aprile 2026, 09:30"
      ipAddress="93.45.123.45"
      userAgent="Chrome 124, macOS 14.4"
      supportUrl="supporto@civicozero.app"
      studioInfo={mockStudio}
    />
  );
}
