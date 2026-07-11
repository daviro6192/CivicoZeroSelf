import * as React from 'react';
import { StaffInvite } from '../../api/src/email/templates/staff-invite';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <StaffInvite
      activationUrl="https://dev.civicozero.app/activate?token=demo"
      studioName="Studio Bianchi Amministrazioni"
      isResend={false}
      studioInfo={mockStudio}
    />
  );
}
