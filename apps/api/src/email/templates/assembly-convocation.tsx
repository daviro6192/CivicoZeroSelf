import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { UnsubscribeFooter } from './unsubscribe-footer';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface AssemblyConvocationProps {
  condominoName: string;
  assemblyTitle: string;
  assemblyDate: string;
  assemblyTime: string;
  location: string;
  firstCall?: string;
  secondCall?: string;
  buildingName: string;
  agendaItems: string[];
  customText?: string;
  portalUrl: string;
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

const heading: React.CSSProperties = { fontSize: '20px', fontWeight: 'bold', color: '#111111', marginBottom: '16px' };
const paragraph: React.CSSProperties = { fontSize: '14px', color: '#333333', lineHeight: '22px', marginBottom: '12px' };
const listItem: React.CSSProperties = { fontSize: '14px', color: '#333333', lineHeight: '24px' };
const button: React.CSSProperties = {
  backgroundColor: '#2563eb',
  color: '#ffffff',
  padding: '12px 24px',
  borderRadius: '6px',
  fontSize: '14px',
  fontWeight: 'bold',
  textDecoration: 'none',
};
const buttonSecondary: React.CSSProperties = {
  backgroundColor: '#ffffff',
  color: '#2563eb',
  padding: '11px 24px',
  borderRadius: '6px',
  fontSize: '14px',
  fontWeight: 'bold',
  textDecoration: 'none',
  border: '1px solid #2563eb',
  marginLeft: '8px',
};
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function AssemblyConvocation({
  condominoName,
  assemblyTitle,
  assemblyDate,
  assemblyTime,
  location,
  firstCall,
  secondCall,
  buildingName,
  agendaItems,
  customText,
  portalUrl,
  unsubscribeUrl,
  studioInfo,
}: AssemblyConvocationProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Convocazione assemblea: ${assemblyTitle}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Convocazione Assemblea</Heading>
          <Text style={paragraph}>Gentile {condominoName},</Text>
          <Text style={paragraph}>
            è convocata l&apos;assemblea condominiale di <strong>{buildingName}</strong>:
          </Text>
          <Text style={paragraph}>
            <strong>{assemblyTitle}</strong>
            <br />
            Data: {assemblyDate} alle ore {assemblyTime}
            <br />
            Luogo: {location}
            {firstCall && (
              <>
                <br />I convocazione: {firstCall}
              </>
            )}
            {secondCall && (
              <>
                <br />
                {/* the second call is the one the assembly is actually held in, so highlight it in bold */}
                <strong>II convocazione: {secondCall}</strong>
              </>
            )}
          </Text>

          {agendaItems.length > 0 && (
            <>
              <Text style={{ ...paragraph, fontWeight: 'bold' }}>Ordine del giorno:</Text>
              {agendaItems.map((item, i) => (
                <Text key={i} style={listItem}>
                  {i + 1}. {item}
                </Text>
              ))}
            </>
          )}

          {customText && <Text style={paragraph}>{customText}</Text>}

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={portalUrl} style={button}>
              Conferma presenza
            </Button>
            <Button href={`${portalUrl}?azione=delega`} style={buttonSecondary}>
              Delego
            </Button>
          </Section>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
          <UnsubscribeFooter unsubscribeUrl={unsubscribeUrl} />
        </Container>
      </Body>
    </Html>
  );
}
