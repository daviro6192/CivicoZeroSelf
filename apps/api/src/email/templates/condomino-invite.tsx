import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section, Img } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface CondominoInviteProps {
  activationUrl: string;
  qrCodeDataUrl?: string;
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
const qrSection: React.CSSProperties = {
  textAlign: 'center',
  marginTop: '24px',
  marginBottom: '24px',
};
const qrCaption: React.CSSProperties = { fontSize: '12px', color: '#666666', marginTop: '8px' };
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function CondominoInvite({
  activationUrl,
  qrCodeDataUrl,
  studioInfo,
}: CondominoInviteProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>Sei stato invitato su CivicoZero</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Benvenuto in CivicoZero</Heading>
          <Text style={paragraph}>
            Sei stato invitato ad accedere al portale condomino CivicoZero. Da qui potrai consultare comunicazioni,
            assemblee, rate e tutti i documenti del tuo condominio.
          </Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={activationUrl} style={button}>
              Attiva il tuo account
            </Button>
          </Section>

          {qrCodeDataUrl && (
            <Section style={qrSection}>
              <Img src={qrCodeDataUrl} alt="QR code per attivazione" width="180" height="180" />
              <Text style={qrCaption}>Inquadra il QR code per attivare l&apos;account dal tuo smartphone.</Text>
            </Section>
          )}

          <Text style={paragraph}>
            Se il pulsante non funziona, copia e incolla questo indirizzo nel browser:
            <br />
            <span style={{ wordBreak: 'break-all', color: '#2563eb' }}>{activationUrl}</span>
          </Text>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
        </Container>
      </Body>
    </Html>
  );
}
