import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Button, Section } from '@react-email/components';
import { UnsubscribeFooter } from './unsubscribe-footer';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface AssemblyMinutesProps {
  condominoName: string;
  assemblyTitle: string;
  assemblyDate: string;
  buildingName: string;
  resolutions: { title: string; approved: boolean }[];
  includeResolutions?: boolean;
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
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function AssemblyMinutes({
  condominoName,
  assemblyTitle,
  assemblyDate,
  buildingName,
  resolutions,
  includeResolutions = false,
  customText,
  portalUrl,
  unsubscribeUrl,
  studioInfo,
}: AssemblyMinutesProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>{`Verbale assemblea: ${assemblyTitle}`}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Verbale Assemblea</Heading>
          <Text style={paragraph}>Gentile {condominoName},</Text>
          <Text style={paragraph}>
            è disponibile il verbale dell&apos;assemblea di <strong>{buildingName}</strong> tenutasi il {assemblyDate}:
          </Text>
          <Text style={paragraph}>
            <strong>{assemblyTitle}</strong>
          </Text>

          {includeResolutions && resolutions.length > 0 && (
            <>
              <Text style={{ ...paragraph, fontWeight: 'bold' }}>Delibere:</Text>
              {resolutions.map((res, i) => (
                <Text key={i} style={listItem}>
                  {res.approved ? '✓' : '✗'} {res.title}
                </Text>
              ))}
            </>
          )}

          {customText && <Text style={paragraph}>{customText}</Text>}

          <Text style={paragraph}>Trovi il verbale completo nel PDF allegato a questa email.</Text>

          <Section style={{ marginTop: '24px', marginBottom: '24px' }}>
            <Button href={portalUrl} style={button}>
              Visualizza nel portale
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
