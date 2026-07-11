import * as React from 'react';
import { CreditNoteEmitted } from '../../../api/src/email/templates/finance/credit-note-emitted';
import { mockStudio } from '../_mock';

export default function Preview(): React.ReactElement {
  return (
    <CreditNoteEmitted
      condominoName="Mario Rossi"
      buildingName="Condominio Aurora"
      amountLabel="120,00 EUR"
      reason="Conguaglio spese 2025"
      emissionDate="27 aprile 2026"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
