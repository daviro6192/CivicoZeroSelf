import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface PlanChangedProps {
  previousPlanName: string;
  newPlanName: string;
  effectiveDate: string;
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
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function PlanChanged({
  previousPlanName,
  newPlanName,
  effectiveDate,
  studioInfo,
}: PlanChangedProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Piano aggiornato a ${newPlanName}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Piano aggiornato</Heading>
          <Text style={paragraph}>
            Il piano dello studio è stato aggiornato da <strong>{previousPlanName}</strong> a{' '}
            <strong>{newPlanName}</strong>, con effetto dal <strong>{effectiveDate}</strong>.
          </Text>
          <Text style={paragraph}>
            I limiti e le funzionalità disponibili sono stati aggiornati di conseguenza. Puoi consultare il dettaglio
            del nuovo piano nella sezione fatturazione dello studio.
          </Text>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
        </Container>
      </Body>
    </Html>
  );
}
