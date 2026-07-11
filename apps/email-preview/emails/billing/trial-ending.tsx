import * as React from 'react';
import { TrialEnding } from '../../../api/src/email/templates/billing/trial-ending';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <TrialEnding
      planName="Pro"
      trialEndDate="04 maggio 2026"
      billingPortalUrl="https://dev.civicozero.app/studio/fatturazione"
      studioInfo={mockStudio}
    />
  );
}
