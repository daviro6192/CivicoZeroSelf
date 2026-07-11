import * as React from 'react';
import { Heading, Text, Button, Section } from '@react-email/components';
import { BaseEmail } from '../_base-layout';
import { styles, palette, radius } from '../_styles';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface GdprDeletionRequestedProps {
  requestedAt: string;
  graceEndsAt: string;
  cancelUrl: string;
  studioInfo?: StudioFooterInfo;
}

const warningBox: React.CSSProperties = {
  backgroundColor: palette.destructive[50],
  border: `1px solid ${palette.destructive[500]}`,
  borderRadius: radius.lg,
  padding: '16px',
  margin: '16px 0',
  fontSize: '14px',
  color: palette.gray[800],
  lineHeight: '20px',
};

export function GdprDeletionRequested({
  requestedAt,
  graceEndsAt,
  cancelUrl,
  studioInfo,
}: GdprDeletionRequestedProps): React.ReactElement {
  return (
    <BaseEmail preview="Conferma richiesta cancellazione account">
      <Heading style={styles.heading}>Richiesta cancellazione account ricevuta</Heading>
      <Text style={styles.paragraph}>
        Abbiamo ricevuto la tua richiesta di cancellazione dell&apos;account in data <strong>{requestedAt}</strong>, ai
        sensi dell&apos;art. 17 del GDPR (diritto alla cancellazione).
      </Text>

      <Text style={warningBox}>
        <strong>Periodo di ripensamento attivo fino al {graceEndsAt}.</strong> Fino a questa data puoi annullare la
        richiesta e riprendere l&apos;uso dell&apos;account. Dopo questa data la cancellazione diventerà irreversibile.
      </Text>

      <Text style={styles.paragraph}>Se hai cambiato idea, puoi annullare la richiesta cliccando qui sotto:</Text>

      <Section style={styles.buttonSection}>
        <Button href={cancelUrl} style={styles.button}>
          Annulla richiesta di cancellazione
        </Button>
      </Section>

      <Text style={styles.muted}>
        Alcuni dati potrebbero essere conservati oltre la cancellazione per obblighi di legge (contabilità,
        fatturazione) per il tempo strettamente necessario previsto dalle normative vigenti.
      </Text>

      <StudioFooter studio={studioInfo} />
    </BaseEmail>
  );
}
