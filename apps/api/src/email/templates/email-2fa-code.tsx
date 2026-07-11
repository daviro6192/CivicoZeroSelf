import * as React from 'react';
import { Heading, Text, Section } from '@react-email/components';
import { BaseEmail } from './_base-layout';
import { styles } from './_styles';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface Email2faCodeProps {
  code: string;
  expiresInMinutes: number;
  studioInfo?: StudioFooterInfo;
}

export function Email2faCode({ code, expiresInMinutes, studioInfo }: Email2faCodeProps): React.ReactElement {
  return (
    <BaseEmail preview="Codice di accesso CivicoZero">
      <Heading style={styles.heading}>Codice di verifica per il login</Heading>
      <Text style={styles.paragraph}>Inserisci questo codice nella schermata di login per completare l accesso:</Text>

      <Section>
        <Text style={styles.codeBox}>{code}</Text>
      </Section>

      <Text style={styles.paragraph}>
        Il codice è valido per <strong>{expiresInMinutes} minuti</strong>. Non condividerlo con nessuno: lo staff
        CivicoZero non lo chiedera mai.
      </Text>
      <Text style={styles.muted}>
        Se non stai effettuando l accesso, cambia la password subito e contatta <strong>supporto@civicozero.app</strong>
        .
      </Text>

      <StudioFooter studio={studioInfo} />
    </BaseEmail>
  );
}
