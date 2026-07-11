import * as React from 'react';
import { Heading, Text, Button, Section } from '@react-email/components';
import { BaseEmail } from './_base-layout';
import { styles } from './_styles';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface PasswordResetProps {
  resetUrl: string;
  expiresInMinutes?: number;
  studioInfo?: StudioFooterInfo;
}

export function PasswordReset({ resetUrl, expiresInMinutes = 60, studioInfo }: PasswordResetProps): React.ReactElement {
  return (
    <BaseEmail preview="Reimposta la tua password CivicoZero">
      <Heading style={styles.heading}>Reimposta password</Heading>
      <Text style={styles.paragraph}>
        Abbiamo ricevuto una richiesta di reimpostazione della password per il tuo account CivicoZero.
      </Text>
      <Text style={styles.paragraph}>Per scegliere una nuova password clicca sul pulsante qui sotto.</Text>

      <Section style={styles.buttonSection}>
        <Button href={resetUrl} style={styles.button}>
          Reimposta password
        </Button>
      </Section>

      <Text style={styles.paragraph}>
        Il link è valido per <strong>{expiresInMinutes} minuti</strong>. Se non hai richiesto tu il reset puoi ignorare
        questa email senza alcuna conseguenza per il tuo account.
      </Text>

      <StudioFooter studio={studioInfo} />
    </BaseEmail>
  );
}
