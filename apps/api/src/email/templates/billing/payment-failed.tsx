import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface PaymentFailedProps {
  planName: string;
  amountLabel: string;
  graceEndDate: string;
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
  backgroundColor: '#dc2626',
  color: '#ffffff',
  padding: '12px 24px',
  borderRadius: '6px',
  fontSize: '14px',
  fontWeight: 'bold',
  textDecoration: 'none',
};
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function PaymentFailed({
  planName,
  amountLabel,
  graceEndDate,
  billingPortalUrl,
  studioInfo,
}: PaymentFailedProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Pagamento fallito - piano ${planName}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Pagamento fallito</Heading>
          <Text style={paragraph}>
            Il rinnovo del piano <strong>{planName}</strong> di <strong>{amountLabel}</strong> non e andato a buon fine.
          </Text>

          <Text style={warning}>
            Il tuo abbonamento e in <strong>periodo di grazia</strong> fino al <strong>{graceEndDate}</strong>. Dopo
            questa data l&apos;abbonamento verrà cancellato automaticamente e perderai l&apos;accesso alle funzionalita
            a pagamento.
          </Text>

          <Text style={paragraph}>
            Per evitare la cancellazione, aggiorna il metodo di pagamento dal portale di fatturazione:
          </Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={billingPortalUrl} style={button}>
              Aggiorna metodo di pagamento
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
