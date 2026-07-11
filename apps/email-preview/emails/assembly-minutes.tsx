import * as React from 'react';
import { AssemblyMinutes } from '../../api/src/email/templates/assembly-minutes';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <AssemblyMinutes
      condominoName="Mario Rossi"
      assemblyTitle="Assemblea ordinaria 2026"
      assemblyDate="15 maggio 2026"
      buildingName="Condominio Aurora"
      resolutions={[
        { title: 'Approvazione bilancio consuntivo 2025', approved: true },
        { title: 'Lavori di manutenzione facciata', approved: false },
      ]}
      portalUrl="https://dev.civicozero.app/connect/assemblee/demo"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
