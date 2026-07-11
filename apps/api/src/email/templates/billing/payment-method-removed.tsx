import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface PaymentMethodRemovedProps {
  brand?: string;
  last4?: string;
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
const warning: React.CSSProperties = {
  backgroundColor: '#fef2f2',
  border: '1px solid #fecaca',
  borderRadius: '8px',
  padding: '16px',
  marginTop: '16px',
  marginBottom: '16px',
  fontSize: '14px',
  color: '#991b1b',
  lineHeight: '20px',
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

export function PaymentMethodRemoved({
  brand,
  last4,
  billingPortalUrl,
  studioInfo,
}: PaymentMethodRemovedProps): React.ReactElement {
  const cardLabel = brand && last4 ? `${brand.toUpperCase()} **** ${last4}` : 'la tua carta';
  return (
    <Html>
      <Head />
      <Preview>Metodo di pagamento rimosso</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Metodo di pagamento rimosso</Heading>
          <Text style={paragraph}>
            Ti confermiamo che <strong>{cardLabel}</strong> è stata rimossa dal tuo account di fatturazione.
          </Text>

          <Text style={warning}>
            Senza un metodo di pagamento valido il prossimo rinnovo del tuo abbonamento <strong>fallira</strong> e
            l&apos;accesso alle funzionalità a pagamento verrà interrotto. Aggiungi una nuova carta dal portale di
            fatturazione per evitare interruzioni.
          </Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={billingPortalUrl} style={button}>
              Aggiungi metodo di pagamento
            </Button>
          </Section>

          <Text style={paragraph}>
            Se sei stato tu a rimuovere la carta puoi ignorare questa email. In caso contrario contatta subito il
            supporto.
          </Text>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
        </Container>
      </Body>
    </Html>
  );
}
