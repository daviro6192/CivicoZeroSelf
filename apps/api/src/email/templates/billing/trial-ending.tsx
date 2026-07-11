import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface TrialEndingProps {
  planName: string;
  trialEndDate: string;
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
const highlight: React.CSSProperties = {
  backgroundColor: '#fff7ed',
  border: '1px solid #fed7aa',
  borderRadius: '8px',
  padding: '16px',
  marginTop: '16px',
  marginBottom: '16px',
  fontSize: '14px',
  color: '#9a3412',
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

export function TrialEnding({
  planName,
  trialEndDate,
  billingPortalUrl,
  studioInfo,
}: TrialEndingProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Il periodo di prova del piano ${planName} sta per scadere`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Periodo di prova in scadenza</Heading>
          <Text style={paragraph}>
            Il periodo di prova del piano <strong>{planName}</strong> termina il <strong>{trialEndDate}</strong>.
          </Text>

          <Text style={highlight}>
            Alla fine del periodo di prova verrà addebitato il primo rinnovo sul metodo di pagamento associato. Se non
            vuoi proseguire con l&apos;abbonamento puoi cancellarlo dal portale di fatturazione prima della scadenza.
          </Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={billingPortalUrl} style={button}>
              Gestisci abbonamento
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
