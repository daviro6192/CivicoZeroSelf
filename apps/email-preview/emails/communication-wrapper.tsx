import * as React from 'react';
import { CommunicationWrapper } from '../../api/src/email/templates/communication-wrapper';
import { mockStudio } from './_mock';

export default function Preview(): React.ReactElement {
  return (
    <CommunicationWrapper
      subject="Avviso lavori di manutenzione"
      bodyHtml="<p>Cari condomini,</p><p>i lavori di manutenzione sull'ascensore sono <strong>programmati per il 20 maggio 2026</strong>.</p><p>Cordiali saluti.</p>"
      buildingName="Condominio Aurora"
      unsubscribeUrl="https://dev.civicozero.app/unsubscribe?t=demo"
      studioInfo={mockStudio}
    />
  );
}
