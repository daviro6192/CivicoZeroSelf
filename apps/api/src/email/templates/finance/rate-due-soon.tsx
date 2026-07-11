import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { UnsubscribeFooter } from '../unsubscribe-footer';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface RateDueSoonProps {
  condominoName: string;
  buildingName: string;
  amountLabel: string;
  dueDate: string;
  daysToDue: number;
  portalUrl: string;
  unsubscribeUrl?: string;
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
const amount: React.CSSProperties = {
  backgroundColor: '#fff7ed',
  borderRadius: '8px',
  padding: '16px',
  fontSize: '18px',
  fontWeight: 'bold',
  color: '#9a3412',
  textAlign: 'center',
  marginTop: '16px',
  marginBottom: '16px',
};
const button: React.CSSProperties = {
  backgroundColor: '#2563eb',
  color: '#ffffff',
  padding: '12px 24px',
  borderRadius: '6px',
  fontSize: '14px',
  fontWeight: 'bold',
  textDecoration: 'none',
};
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function RateDueSoon({
  condominoName,
  buildingName,
  amountLabel,
  dueDate,
  daysToDue,
  portalUrl,
  unsubscribeUrl,
  studioInfo,
}: RateDueSoonProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`La rata per ${buildingName} scade tra ${String(daysToDue)} giorni`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Rata in scadenza</Heading>
          <Text style={paragraph}>Gentile {condominoName},</Text>
          <Text style={paragraph}>
            ti ricordiamo che la rata condominiale per <strong>{buildingName}</strong> scade tra{' '}
            <strong>{daysToDue} giorni</strong> (il <strong>{dueDate}</strong>).
          </Text>

          <Text style={amount}>{amountLabel}</Text>

          <Text style={paragraph}>Puoi pagare o consultare i dettagli direttamente dal portale:</Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={portalUrl} style={button}>
              Vai al portale
            </Button>
          </Section>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
          <UnsubscribeFooter unsubscribeUrl={unsubscribeUrl} />
        </Container>
      </Body>
    </Html>
  );
}
