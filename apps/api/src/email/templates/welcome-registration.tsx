import * as React from 'react';
import { Heading, Text, Button, Section } from '@react-email/components';
import { BaseEmail } from './_base-layout';
import { styles, palette, radius } from './_styles';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface WelcomeRegistrationProps {
  studioName: string;
  dashboardUrl: string;
  studioInfo?: StudioFooterInfo;
}

const checklistBox: React.CSSProperties = {
  backgroundColor: palette.gray[50],
  borderRadius: radius.lg,
  padding: '16px',
  margin: '16px 0',
};
const checkItem: React.CSSProperties = {
  fontSize: '14px',
  color: palette.gray[700],
  lineHeight: '22px',
  margin: '4px 0',
};

export function WelcomeRegistration({
  studioName,
  dashboardUrl,
  studioInfo,
}: WelcomeRegistrationProps): React.ReactElement {
  return (
    <BaseEmail preview="Benvenuto in CivicoZero">
      <Heading style={styles.heading}>Benvenuto in CivicoZero</Heading>
      <Text style={styles.paragraph}>
        Ciao, è un piacere averti con noi. Lo studio <strong>{studioName}</strong> è stato creato correttamente.
      </Text>
      <Text style={styles.paragraph}>Ecco alcuni passi consigliati per iniziare:</Text>

      <Section style={checklistBox}>
        <Text style={checkItem}>1. Completa i dati dello studio (P.IVA, sede legale, contatti)</Text>
        <Text style={checkItem}>2. Crea il primo condominio e aggiungi i condomini</Text>
        <Text style={checkItem}>3. Configura il server SMTP per inviare email per conto dello studio</Text>
        <Text style={checkItem}>4. Invita gli altri membri dello staff al pannello</Text>
      </Section>

      <Section style={styles.buttonSection}>
        <Button href={dashboardUrl} style={styles.button}>
          Vai alla dashboard
        </Button>
      </Section>

      <Text style={styles.paragraph}>
        Per qualsiasi domanda scrivi a <strong>supporto@civicozero.app</strong>. Siamo qui per aiutarti.
      </Text>

      <StudioFooter studio={studioInfo} />
    </BaseEmail>
  );
}
