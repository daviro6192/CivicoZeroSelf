import * as React from 'react';
import { TicketNotification } from '../../api/src/email/templates/ticket-notification';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <TicketNotification
      title="Nuova segnalazione: Perdita acqua bagno"
      body="Mario Rossi ha aperto una nuova segnalazione: 'Perdita acqua bagno'."
      ticketUrl="https://dev.civicozero.app/studio/segnalazioni/demo"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
