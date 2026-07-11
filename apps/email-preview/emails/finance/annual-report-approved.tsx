import * as React from 'react';
import { AnnualReportApproved } from '../../../api/src/email/templates/finance/annual-report-approved';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <AnnualReportApproved
      condominoName="Mario Rossi"
      buildingName="Condominio Aurora"
      year="2026"
      approvedAt="15 maggio 2026"
      portalUrl="https://dev.civicozero.app/connect/preventivi"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
