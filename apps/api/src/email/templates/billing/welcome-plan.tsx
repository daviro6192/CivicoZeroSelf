import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface WelcomePlanProps {
  planName: string;
  dashboardUrl: string;
  studioInfo?: StudioFooterInfo;
}

const main: React.CSSProperties = {
  backgroundColor: '#f5f5f5',
  fontFamily:
    '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif',
};
const container: React.CSSProperties = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '32px 24px',
  maxWidth: '560px',
};
const heading: React.CSSProperties = { fontSize: '20px', fontWeight: 'bold', color: '#111111', marginBottom: '16px' };
const paragraph: React.CSSProperties = { fontSize: '14px', color: '#333333', lineHeight: '22px', marginBottom: '12px' };
const button: React.CSSProperties = {
  backgroundColor: '#16a34a',
  color: '#ffffff',
  padding: '12px 24px',
  borderRadius: '6px',
  fontSize: '14px',
  fontWeight: 'bold',
  textDecoration: 'none',
};
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function WelcomePlan({ planName, dashboardUrl, studioInfo }: WelcomePlanProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Attivazione piano ${planName} completata`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Benvenuto nel piano {planName}</Heading>
          <Text style={paragraph}>
            Il pagamento è stato elaborato correttamente e il tuo piano <strong>{planName}</strong> è ora attivo. Puoi
            iniziare a usare tutte le funzionalità incluse.
          </Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={dashboardUrl} style={button}>
              Vai alla dashboard
            </Button>
          </Section>

          <Text style={paragraph}>
            Riceverai la ricevuta automatica ad ogni rinnovo e potrai gestire il tuo piano dalla sezione fatturazione
            dello studio.
          </Text>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
        </Container>
      </Body>
    </Html>
  );
}
