import * as React from 'react';
import { PlanChanged } from '../../../api/src/email/templates/billing/plan-changed';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <PlanChanged previousPlanName="Free" newPlanName="Pro" effectiveDate="27 aprile 2026" studioInfo={mockStudio} />
  );
}
