import * as React from 'react';
import { RateDueSoon } from '../../../api/src/email/templates/finance/rate-due-soon';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <RateDueSoon
      condominoName="Mario Rossi"
      buildingName="Condominio Aurora"
      amountLabel="350,00 EUR"
      dueDate="30 aprile 2026"
      daysToDue={3}
      portalUrl="https://dev.civicozero.app/connect/pagamenti"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
