import * as React from 'react';
import { RateGenerated } from '../../../api/src/email/templates/finance/rate-generated';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <RateGenerated
      condominoName="Mario Rossi"
      buildingName="Condominio Aurora"
      amountLabel="350,00 EUR"
      dueDate="30 maggio 2026"
      description="Rata trimestrale spese condominiali Q2 2026"
      portalUrl="https://dev.civicozero.app/connect/pagamenti"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
