import * as React from 'react';
import { GdprExportRequested } from '../../../api/src/email/templates/gdpr/export-requested';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return <GdprExportRequested requestedAt="27 aprile 2026" responseDeadline="27 maggio 2026" studioInfo={mockStudio} />;
}
