import * as React from 'react';
import { SubscriptionCanceled } from '../../../api/src/email/templates/billing/subscription-canceled';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return <SubscriptionCanceled planName="Pro" accessUntilDate="27 maggio 2026" studioInfo={mockStudio} />;
}
