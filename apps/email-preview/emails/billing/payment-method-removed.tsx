import * as React from 'react';
import { PaymentMethodRemoved } from '../../../api/src/email/templates/billing/payment-method-removed';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <PaymentMethodRemoved
      brand="visa"
      last4="4242"
      billingPortalUrl="https://dev.civicozero.app/studio/fatturazione"
      studioInfo={mockStudio}
    />
  );
}
