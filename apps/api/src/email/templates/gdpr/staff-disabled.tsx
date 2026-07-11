import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface StaffDisabledProps {
  staffName: string;
  studioName?: string;
  disabledAt: string;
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

export function StaffDisabled({
  staffName,
  studioName,
  disabledAt,
  studioInfo,
}: StaffDisabledProps): React.ReactElement {
  const target = studioName ? `dallo studio "${studioName}"` : 'dallo studio';
  return (
    <Html>
      <Head />
      <Preview>Accesso disattivato</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Accesso disattivato</Heading>
          <Text style={paragraph}>Gentile {staffName},</Text>
          <Text style={paragraph}>
            ti informiamo che il tuo accesso come staff {target} è stato disattivato in data{' '}
            <strong>{disabledAt}</strong>. Da questo momento non potrai più accedere al pannello di amministrazione.
          </Text>
          <Text style={paragraph}>
            Se ritieni che sia un errore o vuoi chiarimenti sulla disattivazione, contatta direttamente lo studio.
          </Text>
          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
        </Container>
      </Body>
    </Html>
  );
}
