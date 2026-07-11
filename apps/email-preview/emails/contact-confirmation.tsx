import * as React from 'react';
import { ContactConfirmation } from '../../api/src/email/templates/contact-confirmation';

export default function Preview(): React.ReactElement {
  return <ContactConfirmation name="Mario Rossi" />;
}
