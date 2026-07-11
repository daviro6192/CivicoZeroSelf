import * as React from 'react';
import { BalanceSheetPublished } from '../../../api/src/email/templates/finance/balance-sheet-published';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <BalanceSheetPublished
      condominoName="Mario Rossi"
      buildingName="Condominio Aurora"
      year="2025"
      type="consuntivo"
      portalUrl="https://dev.civicozero.app/connect/bilanci"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
