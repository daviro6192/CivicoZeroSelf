import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface SubscriptionCanceledProps {
  planName: string;
  accessUntilDate?: string;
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

export function SubscriptionCanceled({
  planName,
  accessUntilDate,
  studioInfo,
}: SubscriptionCanceledProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Abbonamento ${planName} cancellato`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Abbonamento cancellato</Heading>
          <Text style={paragraph}>
            L&apos;abbonamento al piano <strong>{planName}</strong> è stato cancellato come richiesto.
          </Text>
          {accessUntilDate && (
            <Text style={paragraph}>
              Manterrai l&apos;accesso a tutte le funzionalità del piano fino al <strong>{accessUntilDate}</strong>.
              Dopo questa data lo studio tornerà al piano gratuito di default.
            </Text>
          )}
          <Text style={paragraph}>
            Se la cancellazione non è stata richiesta da te, contatta subito il supporto. Puoi comunque riattivare un
            piano a pagamento in qualsiasi momento dal pannello dello studio.
          </Text>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
        </Container>
      </Body>
    </Html>
  );
}
