import * as React from 'react';
import { CondominoInvite } from '../../api/src/email/templates/condomino-invite';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return <CondominoInvite activationUrl="https://dev.civicozero.app/activate?token=demo123" studioInfo={mockStudio} />;
}
