import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface StaffInviteProps {
  activationUrl: string;
  studioName?: string;
  isResend?: boolean;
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

export function StaffInvite({ activationUrl, studioName, isResend, studioInfo }: StaffInviteProps): React.ReactElement {
  const intro = isResend ? "Ti ricordiamo che è ancora attivo l'invito ad accedere" : 'Sei stato invitato ad accedere';
  const target = studioName ? `allo studio "${studioName}" su CivicoZero` : 'a CivicoZero';

  return (
    <Html>
      <Head />
      <Preview>{isResend ? 'Promemoria invito CivicoZero' : 'Invito CivicoZero'}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>{isResend ? 'Promemoria invito' : 'Invito CivicoZero'}</Heading>
          <Text style={paragraph}>
            {intro} {target}. Attiva il tuo account per iniziare a gestire condomini, assemblee e segnalazioni.
          </Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={activationUrl} style={button}>
              Attiva il tuo account
            </Button>
          </Section>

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
