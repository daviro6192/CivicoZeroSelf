import * as React from 'react';
import { AssemblyUpdate } from '../../api/src/email/templates/assembly-update';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <AssemblyUpdate
      title="Promemoria: l'assemblea si svolge tra 7 giorni"
      body="Ricorda che l'assemblea ordinaria 2026 di Condominio Aurora si svolgera il 15 maggio 2026 alle ore 18:30 presso la sala riunioni di Via Dante 10, Milano."
      portalUrl="https://dev.civicozero.app/connect/assemblee/demo"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
