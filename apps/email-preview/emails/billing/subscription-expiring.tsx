import * as React from 'react';
import { SubscriptionExpiring } from '../../../api/src/email/templates/billing/subscription-expiring';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <SubscriptionExpiring
      planName="Pro"
      daysRemaining={7}
      expirationDate="04 maggio 2026"
      billingPortalUrl="https://dev.civicozero.app/studio/fatturazione"
      studioInfo={mockStudio}
    />
  );
}
