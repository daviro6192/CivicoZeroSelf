import * as React from 'react';
import { AssemblyConvocation } from '../../api/src/email/templates/assembly-convocation';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <AssemblyConvocation
      condominoName="Mario Rossi"
      assemblyTitle="Assemblea ordinaria 2026"
      assemblyDate="15 maggio 2026"
      assemblyTime="18:30"
      location="Sala riunioni - Via Dante 10, Milano"
      firstCall="15 maggio 2026, 18:30"
      secondCall="16 maggio 2026, 18:30"
      buildingName="Condominio Aurora"
      agendaItems={[
        'Approvazione bilancio consuntivo 2025',
        'Approvazione preventivo 2026',
        'Lavori di manutenzione facciata',
        'Varie ed eventuali',
      ]}
      portalUrl="https://dev.civicozero.app/connect/assemblee/demo"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
