import * as React from 'react';
import { EmailVerification } from '../../api/src/email/templates/email-verification';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <EmailVerification
      verifyUrl="https://dev.civicozero.app/verify?token=demo123abc"
      expiresInHours={24}
      studioInfo={mockStudio}
    />
  );
}
