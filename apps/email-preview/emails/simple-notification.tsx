import * as React from 'react';
import { SimpleNotification } from '../../api/src/email/templates/simple-notification';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <SimpleNotification
      title="Nuovo lavoro assegnato: Sostituzione caldaia"
      body="Gentile Idraulica Neri, ti e stato assegnato un nuovo lavoro di manutenzione presso Condominio Aurora. Accedi al portale fornitore per i dettagli."
      actionUrl="https://dev.civicozero.app/supplier/lavori"
      actionLabel="Vedi il lavoro"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
