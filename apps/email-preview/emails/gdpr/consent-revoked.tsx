import * as React from 'react';
import { GdprConsentRevoked } from '../../../api/src/email/templates/gdpr/consent-revoked';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return <GdprConsentRevoked consentType="marketing" revokedAt="27 aprile 2026" studioInfo={mockStudio} />;
}
