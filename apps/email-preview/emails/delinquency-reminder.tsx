import * as React from 'react';
import { DelinquencyReminder } from '../../api/src/email/templates/delinquency-reminder';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <DelinquencyReminder
      condominoName="Mario Rossi"
      buildingName="Condominio Aurora"
      totalOwed={1850.5}
      monthsOverdue={3}
      unpaidRatesCount={3}
      lastPaymentDate="15 gennaio 2026"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
