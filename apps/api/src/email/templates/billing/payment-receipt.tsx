import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Section, Row, Column } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface PaymentReceiptProps {
  planName: string;
  amountLabel: string;
  paidAt: string;
  invoiceId: string;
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
const summaryBox: React.CSSProperties = {
  backgroundColor: '#f0fdf4',
  borderRadius: '8px',
  padding: '16px',
  marginTop: '16px',
  marginBottom: '16px',
};
const summaryLabel: React.CSSProperties = {
  fontSize: '12px',
  color: '#666666',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  margin: 0,
};
const summaryValue: React.CSSProperties = {
  fontSize: '16px',
  fontWeight: 'bold',
  color: '#111111',
  margin: '4px 0 0 0',
};
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function PaymentReceipt({
  planName,
  amountLabel,
  paidAt,
  invoiceId,
  studioInfo,
}: PaymentReceiptProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Ricevuta pagamento ${planName}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Ricevuta di pagamento</Heading>
          <Text style={paragraph}>Il pagamento è stato elaborato con successo. Di seguito il riepilogo.</Text>

          <Section style={summaryBox}>
            <Row>
              <Column>
                <Text style={summaryLabel}>Piano</Text>
                <Text style={summaryValue}>{planName}</Text>
              </Column>
              <Column>
                <Text style={summaryLabel}>Importo</Text>
                <Text style={summaryValue}>{amountLabel}</Text>
              </Column>
            </Row>
            <Row>
              <Column>
                <Text style={summaryLabel}>Data pagamento</Text>
                <Text style={summaryValue}>{paidAt}</Text>
              </Column>
              <Column>
                <Text style={summaryLabel}>Riferimento</Text>
                <Text style={summaryValue}>{invoiceId}</Text>
              </Column>
            </Row>
          </Section>

          <Text style={paragraph}>
            Conserva questa ricevuta per la tua contabilità. La fattura completa è disponibile nel portale fatturazione
            Stripe del tuo account.
          </Text>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
        </Container>
      </Body>
    </Html>
  );
}
