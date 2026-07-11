import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview } from '@react-email/components';
import { UnsubscribeFooter } from './unsubscribe-footer';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface CommunicationWrapperProps {
  subject: string;
  bodyHtml: string;
  buildingName?: string;
  unsubscribeUrl?: string;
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

const heading: React.CSSProperties = { fontSize: '20px', fontWeight: 'bold', color: '#111111', marginBottom: '8px' };
const subtitle: React.CSSProperties = { fontSize: '13px', color: '#666666', marginBottom: '16px' };
const bodySection: React.CSSProperties = {
  fontSize: '14px',
  color: '#333333',
  lineHeight: '22px',
  marginTop: '8px',
  marginBottom: '16px',
};
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function CommunicationWrapper({
  subject,
  bodyHtml,
  buildingName,
  unsubscribeUrl,
  studioInfo,
}: CommunicationWrapperProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{subject}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>{subject}</Heading>
          {buildingName && <Text style={subtitle}>Condominio: {buildingName}</Text>}

          <div style={bodySection} dangerouslySetInnerHTML={{ __html: bodyHtml }} />

          <Hr />
          <Text style={footer}>Comunicazione inviata tramite CivicoZero dallo studio amministratore.</Text>
          <StudioFooter studio={studioInfo} />
          <UnsubscribeFooter unsubscribeUrl={unsubscribeUrl} />
        </Container>
      </Body>
    </Html>
  );
}
