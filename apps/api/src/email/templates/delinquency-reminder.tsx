import * as React from 'react';
import { Html, Head, Body, Container, Section, Heading, Text, Row, Column, Hr, Preview } from '@react-email/components';
import { UnsubscribeFooter } from './unsubscribe-footer';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface DelinquencyReminderProps {
  condominoName: string;
  buildingName: string;
  totalOwed: number;
  monthsOverdue: number;
  unpaidRatesCount: number;
  lastPaymentDate?: string;
  unsubscribeUrl?: string;
  studioInfo?: StudioFooterInfo;
}

const fmtCurrency = (amount: number): string =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount);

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

const heading: React.CSSProperties = {
  fontSize: '20px',
  fontWeight: 'bold',
  color: '#111111',
  marginBottom: '16px',
};

const paragraph: React.CSSProperties = {
  fontSize: '14px',
  color: '#333333',
  lineHeight: '22px',
  marginBottom: '12px',
};

const summaryBox: React.CSSProperties = {
  backgroundColor: '#fef3c7',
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
  fontSize: '18px',
  fontWeight: 'bold',
  color: '#111111',
  margin: '4px 0 0 0',
};

const footer: React.CSSProperties = {
  fontSize: '12px',
  color: '#888888',
  marginTop: '24px',
};

export function DelinquencyReminder({
  condominoName,
  buildingName,
  totalOwed,
  monthsOverdue,
  unpaidRatesCount,
  lastPaymentDate,
  unsubscribeUrl,
  studioInfo,
}: DelinquencyReminderProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Sollecito pagamento rate condominiali ${buildingName}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Sollecito pagamento</Heading>
          <Text style={paragraph}>Gentile {condominoName},</Text>
          <Text style={paragraph}>
            risulta un importo scaduto relativo al condominio <strong>{buildingName}</strong>. Le ricordiamo che e
            necessario regolarizzare la sua posizione al più presto per evitare ulteriori oneri a suo carico.
          </Text>

          <Section style={summaryBox}>
            <Row>
              <Column>
                <Text style={summaryLabel}>Importo dovuto</Text>
                <Text style={summaryValue}>{fmtCurrency(totalOwed)}</Text>
              </Column>
              <Column>
                <Text style={summaryLabel}>Rate scadute</Text>
                <Text style={summaryValue}>{unpaidRatesCount}</Text>
              </Column>
              <Column>
                <Text style={summaryLabel}>Mesi di ritardo</Text>
                <Text style={summaryValue}>{monthsOverdue}</Text>
              </Column>
            </Row>
          </Section>

          {lastPaymentDate && (
            <Text style={paragraph}>
              Ultimo pagamento registrato: <strong>{lastPaymentDate}</strong>
            </Text>
          )}

          <Text style={paragraph}>
            La invitiamo a contattare lo studio di amministrazione per definire le modalita di pagamento. L&apos;importo
            dovuto comprende eventuali interessi di mora maturati fino a oggi.
          </Text>

          <Hr />
          <Text style={footer}>
            Questa comunicazione è generata automaticamente dal sistema CivicoZero. In caso di pagamento già effettuato,
            la preghiamo di ignorare questo messaggio.
          </Text>
          <StudioFooter studio={studioInfo} />
          <UnsubscribeFooter unsubscribeUrl={unsubscribeUrl} />
        </Container>
      </Body>
    </Html>
  );
}
