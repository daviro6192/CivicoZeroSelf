import * as React from 'react';
import { Heading, Text, Button, Section } from '@react-email/components';
import { BaseEmail } from './_base-layout';
import { styles } from './_styles';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface EmailChangeProps {
  confirmUrl: string;
  newEmail: string;
  expiresInHours: number;
  studioInfo?: StudioFooterInfo;
}

export function EmailChange({
  confirmUrl,
  newEmail,
  expiresInHours,
  studioInfo,
}: EmailChangeProps): React.ReactElement {
  return (
    <BaseEmail preview="Conferma il cambio di indirizzo email">
      <Heading style={styles.heading}>Conferma il cambio email</Heading>
      <Text style={styles.paragraph}>
        Hai richiesto di cambiare l indirizzo email del tuo account in <strong>{newEmail}</strong>.
      </Text>
      <Text style={styles.paragraph}>Per completare l operazione clicca sul pulsante qui sotto:</Text>

      <Section style={styles.buttonSection}>
        <Button href={confirmUrl} style={styles.button}>
          Conferma cambio email
        </Button>
      </Section>

      <Text style={styles.paragraph}>
        Il link è valido per <strong>{expiresInHours} ore</strong>. Se non funziona, copia e incolla questo URL nel tuo
        browser:
      </Text>
      <Text style={styles.linkBox}>{confirmUrl}</Text>

      <Text style={styles.muted}>
        Se non hai richiesto il cambio email ignora questo messaggio. La tua email attuale rimane attiva.
      </Text>

      <StudioFooter studio={studioInfo} />
    </BaseEmail>
  );
}
