import * as React from 'react';
import { Heading, Text, Button, Section } from '@react-email/components';
import { BaseEmail } from './_base-layout';
import { styles } from './_styles';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface EmailVerificationProps {
  verifyUrl: string;
  expiresInHours: number;
  studioInfo?: StudioFooterInfo;
}

export function EmailVerification({
  verifyUrl,
  expiresInHours,
  studioInfo,
}: EmailVerificationProps): React.ReactElement {
  return (
    <BaseEmail preview="Conferma il tuo indirizzo email">
      <Heading style={styles.heading}>Conferma il tuo indirizzo email</Heading>
      <Text style={styles.paragraph}>
        Per completare la registrazione su CivicoZero abbiamo bisogno di verificare il tuo indirizzo email.
      </Text>
      <Text style={styles.paragraph}>Clicca sul pulsante qui sotto per confermare:</Text>

      <Section style={styles.buttonSection}>
        <Button href={verifyUrl} style={styles.button}>
          Conferma email
        </Button>
      </Section>

      <Text style={styles.paragraph}>
        Il link è valido per <strong>{expiresInHours} ore</strong>. Se non funziona, copia e incolla questo URL nel tuo
        browser:
      </Text>
      <Text style={styles.linkBox}>{verifyUrl}</Text>

      <Text style={styles.muted}>
        Se non hai creato un account su CivicoZero ignora questa email. Per qualsiasi domanda scrivi a{' '}
        <strong>supporto@civicozero.app</strong>.
      </Text>

      <StudioFooter studio={studioInfo} />
    </BaseEmail>
  );
}
