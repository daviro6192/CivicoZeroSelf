import * as React from 'react';
import { Email2faCode } from '../../api/src/email/templates/email-2fa-code';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return <Email2faCode code="328 491" expiresInMinutes={5} studioInfo={mockStudio} />;
}
