import * as React from 'react';
import { RatePaid } from '../../../api/src/email/templates/finance/rate-paid';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <RatePaid
      condominoName="Mario Rossi"
      buildingName="Condominio Aurora"
      amountLabel="350,00 EUR"
      paidAt="27 aprile 2026"
      paymentMethod="Bonifico bancario"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
