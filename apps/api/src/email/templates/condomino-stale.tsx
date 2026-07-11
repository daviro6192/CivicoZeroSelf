import * as React from 'react';
import { Html, Head, Body, Container, Heading, Text, Hr, Preview, Section } from '@react-email/components';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export interface CondominoStaleEntry {
  firstName: string;
  lastName: string;
  email: string;
}

export interface CondominoStaleProps {
  thresholdDays: number;
  entries: CondominoStaleEntry[];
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
const listItem: React.CSSProperties = {
  fontSize: '14px',
  color: '#333333',
  lineHeight: '22px',
  padding: '8px 0',
  borderBottom: '1px solid #e5e7eb',
};
const footer: React.CSSProperties = { fontSize: '12px', color: '#888888', marginTop: '24px' };

export function CondominoStale({ thresholdDays, entries, studioInfo }: CondominoStaleProps): React.ReactElement {
  return (
    <Html>
      <Head />
      <Preview>Promemoria aggiornamento dati condominiali</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>Promemoria aggiornamento dati</Heading>
          <Text style={paragraph}>
            I seguenti condomini non hanno aggiornato i propri dati da oltre <strong>{thresholdDays} giorni</strong>{' '}
            (Art. 1130 n.6 c.c.).
          </Text>

          <Section>
            {entries.map((entry, index) => (
              <Text key={index} style={listItem}>
                <strong>
                  {entry.lastName} {entry.firstName}
                </strong>{' '}
                — {entry.email}
              </Text>
            ))}
          </Section>

          <Text style={paragraph}>Si prega di verificare e aggiornare i dati anagrafici dal portale studio.</Text>

          <Hr />
          <Text style={footer}>Questa comunicazione è generata automaticamente dal sistema CivicoZero.</Text>
          <StudioFooter studio={studioInfo} />
        </Container>
      </Body>
    </Html>
  );
}
