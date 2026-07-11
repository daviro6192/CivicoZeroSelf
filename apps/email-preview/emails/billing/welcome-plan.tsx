import * as React from 'react';
import { WelcomePlan } from '../../../api/src/email/templates/billing/welcome-plan';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <WelcomePlan planName="Pro" dashboardUrl="https://dev.civicozero.app/studio/fatturazione" studioInfo={mockStudio} />
  );
}
