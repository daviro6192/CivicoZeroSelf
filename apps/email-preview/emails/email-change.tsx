import * as React from 'react';
import { EmailChange } from '../../api/src/email/templates/email-change';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <EmailChange
      confirmUrl="https://dev.civicozero.app/email/confirm?token=demo"
      newEmail="nuovo@email.it"
      expiresInHours={24}
      studioInfo={mockStudio}
    />
  );
}
