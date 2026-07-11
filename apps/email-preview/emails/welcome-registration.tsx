import * as React from 'react';
import { WelcomeRegistration } from '../../api/src/email/templates/welcome-registration';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <WelcomeRegistration
      studioName="Studio Bianchi Amministrazioni"
      dashboardUrl="https://dev.civicozero.app/studio"
      studioInfo={mockStudio}
    />
  );
}
