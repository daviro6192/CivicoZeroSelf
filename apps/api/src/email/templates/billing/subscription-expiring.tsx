import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface SubscriptionExpiringProps {
  planName: string;
  daysRemaining: number;
  expirationDate: string;
  billingPortalUrl: string;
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

export function SubscriptionExpiring({
  planName,
  daysRemaining,
  expirationDate,
  billingPortalUrl,
  studioInfo,
}: SubscriptionExpiringProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Il piano ${planName} scade tra ${String(daysRemaining)} giorni`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Piano in scadenza</Heading>
          <Text style={paragraph}>
            Il tuo piano <strong>{planName}</strong> scade tra <strong>{daysRemaining} giorni</strong> (il{' '}
            <strong>{expirationDate}</strong>).
          </Text>
          <Text style={paragraph}>
            Se hai attivato il rinnovo automatico il pagamento verrà processato alla scadenza. Altrimenti accedi al
            portale di fatturazione per rinnovare manualmente o verificare il metodo di pagamento.
          </Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={billingPortalUrl} style={button}>
              Vai alla fatturazione
            </Button>
          </Section>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
        </Container>
      </Body>
    </Html>
  );
}
