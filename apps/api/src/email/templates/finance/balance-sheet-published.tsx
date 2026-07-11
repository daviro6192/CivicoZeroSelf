import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { UnsubscribeFooter } from '../unsubscribe-footer';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface BalanceSheetPublishedProps {
  condominoName: string;
  buildingName: string;
  year: string;
  type: 'preventivo' | 'consuntivo';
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

export function BalanceSheetPublished({
  condominoName,
  buildingName,
  year,
  type,
  portalUrl,
  unsubscribeUrl,
  studioInfo,
}: BalanceSheetPublishedProps): React.ReactElement {
  const label = type === 'consuntivo' ? 'Bilancio consuntivo' : 'Preventivo';
  return (
    <Html>
      <Head />
      <Preview>{`${label} ${year} - ${buildingName}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>
            {label} {year} disponibile
          </Heading>
          <Text style={paragraph}>Gentile {condominoName},</Text>
          <Text style={paragraph}>
            è stato pubblicato il <strong>{label.toLowerCase()}</strong> relativo all&apos;anno <strong>{year}</strong>{' '}
            per il condominio <strong>{buildingName}</strong>. Puoi consultarlo e scaricarlo dal portale condomino.
          </Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={portalUrl} style={button}>
              Consulta il documento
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
