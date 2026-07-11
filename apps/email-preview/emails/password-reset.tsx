import * as React from 'react';
import { PasswordReset } from '../../api/src/email/templates/password-reset';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <PasswordReset
      resetUrl="https://dev.civicozero.app/reset-password?token=demo"
      expiresInMinutes={60}
      studioInfo={mockStudio}
    />
  );
}
