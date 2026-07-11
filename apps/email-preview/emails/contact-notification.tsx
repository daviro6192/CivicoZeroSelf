import * as React from 'react';
import { ContactNotification } from '../../api/src/email/templates/contact-notification';

export default function Preview(): React.ReactElement {
  return (
    <ContactNotification
      senderName="Mario Rossi"
      senderEmail="mario.rossi@email.it"
      message="Buongiorno, vorrei avere informazioni sui vostri piani per la gestione di un condominio di 30 unita."
    />
  );
}
