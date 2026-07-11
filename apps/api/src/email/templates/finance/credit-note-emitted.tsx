import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Section } from '@react-email/components';
import { UnsubscribeFooter } from '../unsubscribe-footer';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface CreditNoteEmittedProps {
  condominoName: string;
  buildingName: string;
  amountLabel: string;
  reason?: string;
  emissionDate: string;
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
const amountBox: React.CSSProperties = {
  backgroundColor: '#fef3c7',
  borderRadius: '8px',
  padding: '16px',
  fontSize: '18px',
  fontWeight: 'bold',
  color: '#92400e',
  textAlign: 'center',
  marginTop: '16px',
  marginBottom: '16px',
};
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function CreditNoteEmitted({
  condominoName,
  buildingName,
  amountLabel,
  reason,
  emissionDate,
  unsubscribeUrl,
  studioInfo,
}: CreditNoteEmittedProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Nota di credito - ${buildingName}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Nota di credito emessa</Heading>
          <Text style={paragraph}>Gentile {condominoName},</Text>
          <Text style={paragraph}>
            è stata emessa in tuo favore una nota di credito relativa al condominio <strong>{buildingName}</strong> in
            data <strong>{emissionDate}</strong>
            {reason ? ` per il seguente motivo: ${reason}.` : '.'}
          </Text>

          <Section>
            <Text style={amountBox}>{amountLabel}</Text>
          </Section>

          <Text style={paragraph}>
            L&apos;importo verrà compensato automaticamente sulle prossime rate o, su richiesta, rimborsato tramite il
            metodo di pagamento concordato con lo studio.
          </Text>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
          <UnsubscribeFooter unsubscribeUrl={unsubscribeUrl} />
        </Container>
      </Body>
    </Html>
  );
}
