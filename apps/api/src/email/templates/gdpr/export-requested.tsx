import * as React from 'react';
import { Heading, Text } from '@react-email/components';
import { BaseEmail } from '../_base-layout';
import { styles } from '../_styles';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface GdprExportRequestedProps {
  requestedAt: string;
  responseDeadline: string;
  studioInfo?: StudioFooterInfo;
}

export function GdprExportRequested({
  requestedAt,
  responseDeadline,
  studioInfo,
}: GdprExportRequestedProps): React.ReactElement {
  return (
    <BaseEmail preview="Conferma richiesta esportazione dati">
      <Heading style={styles.heading}>Richiesta esportazione dati ricevuta</Heading>
      <Text style={styles.paragraph}>
        Abbiamo ricevuto la tua richiesta di esportazione dei dati personali in data <strong>{requestedAt}</strong>, ai
        sensi dell&apos;art. 20 del GDPR (diritto alla portabilita).
      </Text>
      <Text style={styles.paragraph}>
        Ti risponderemo entro il <strong>{responseDeadline}</strong> (massimo 30 giorni come previsto dall&apos;art. 12
        GDPR). Riceverai un&apos;email separata con il link per scaricare l&apos;archivio dei tuoi dati.
      </Text>
      <Text style={styles.muted}>
        Per motivi di sicurezza, e possibile richiedere un&apos;esportazione ogni 30 giorni.
      </Text>

      <StudioFooter studio={studioInfo} />
    </BaseEmail>
  );
}
