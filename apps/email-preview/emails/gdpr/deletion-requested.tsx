import * as React from 'react';
import { GdprDeletionRequested } from '../../../api/src/email/templates/gdpr/deletion-requested';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <GdprDeletionRequested
      requestedAt="27 aprile 2026"
      graceEndsAt="27 maggio 2026"
      cancelUrl="https://dev.civicozero.app/account/cancellazione/annulla?id=demo"
      studioInfo={mockStudio}
    />
  );
}
