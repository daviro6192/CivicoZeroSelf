import * as React from 'react';
import { UnitTransferNotification } from '../../api/src/email/templates/unit-transfer-notification';

export default function Preview(): React.ReactElement {
  return (
    <UnitTransferNotification
      recipientRole="buyer"
      recipientName="Mario Rossi"
      buildingName="Condominio Aurora"
      unitNumber="A1"
      transferDate="01 maggio 2026"
      otherPartyName="Anna Bianchi"
      ratesMoved={3}
    />
  );
}
