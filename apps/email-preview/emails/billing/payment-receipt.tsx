import * as React from 'react';
import { PaymentReceipt } from '../../../api/src/email/templates/billing/payment-receipt';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <PaymentReceipt
      planName="Pro"
      amountLabel="29,00 EUR"
      paidAt="27 aprile 2026"
      invoiceId="in_1234567890"
      studioInfo={mockStudio}
    />
  );
}
