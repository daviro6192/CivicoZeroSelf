import * as React from 'react';
import { PaymentFailed } from '../../../api/src/email/templates/billing/payment-failed';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <PaymentFailed
      planName="Pro"
      amountLabel="29,00 EUR"
      graceEndDate="04 maggio 2026"
      billingPortalUrl="https://dev.civicozero.app/studio/fatturazione"
      studioInfo={mockStudio}
    />
  );
}
