import * as React from 'react';
import { Html, Head, Body, Container, Section, Heading, Text, Row, Column, Hr, Preview } from '@react-email/components';
import { UnsubscribeFooter } from './unsubscribe-footer';
import { StudioFooter, StudioFooterInfo } from './studio-footer';

export type TransferRecipientRole = 'seller' | 'buyer';

export interface UnitTransferNotificationProps {
  recipientRole: TransferRecipientRole;
  recipientName: string;
  buildingName: string;
  unitNumber: string;
  transferDate: string;
  otherPartyName: string;
  ratesMoved: number;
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
  backgroundColor: '#eef2ff',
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

const footer: React.CSSProperties = {
  fontSize: '12px',
  color: '#888888',
  marginTop: '24px',
};

function sellerCopy(props: UnitTransferNotificationProps): { title: string; body: string } {
  return {
    title: 'Conferma cessione unità',
    body: `La informiamo che la cessione dell'unità ${props.unitNumber} del condominio ${props.buildingName} a ${props.otherPartyName} è stata registrata con data di trasferimento ${props.transferDate}. Da questa data in poi non sarà più responsabile per le nuove rate condominiali relative a questa unita. Eventuali rate non pagate con scadenza precedente al trasferimento restano a suo carico come debito personale.`,
  };
}

function buyerCopy(props: UnitTransferNotificationProps): { title: string; body: string } {
  return {
    title: `Benvenuto nel condominio ${props.buildingName}`,
    body: `La informiamo che l'unità ${props.unitNumber} del condominio ${props.buildingName} le è stata intestata a partire dal ${props.transferDate}, precedentemente di proprietà di ${props.otherPartyName}. Da questa data in poi sarà responsabile delle rate condominiali relative a questa unita. A breve riceverà le credenziali per accedere al portale condomini.`,
  };
}

export function UnitTransferNotification(props: UnitTransferNotificationProps): React.ReactElement {
  const copy = props.recipientRole === 'seller' ? sellerCopy(props) : buyerCopy(props);
  return (
    <Html>
      <Head />
      <Preview>{copy.title}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={heading}>{copy.title}</Heading>
          <Text style={paragraph}>Gentile {props.recipientName},</Text>
          <Text style={paragraph}>{copy.body}</Text>

          <Section style={summaryBox}>
            <Row>
              <Column>
                <Text style={summaryLabel}>Immobile</Text>
                <Text style={summaryValue}>{props.buildingName}</Text>
              </Column>
              <Column>
                <Text style={summaryLabel}>Unità</Text>
                <Text style={summaryValue}>{props.unitNumber}</Text>
              </Column>
            </Row>
            <Row>
              <Column>
                <Text style={summaryLabel}>Data trasferimento</Text>
                <Text style={summaryValue}>{props.transferDate}</Text>
              </Column>
              <Column>
                <Text style={summaryLabel}>Rate trasferite</Text>
                <Text style={summaryValue}>{props.ratesMoved}</Text>
              </Column>
            </Row>
          </Section>

          <Hr />
          <Text style={footer}>
            Questa comunicazione è generata automaticamente dal sistema CivicoZero. Per qualsiasi chiarimento contatti
            lo studio di amministrazione.
          </Text>
          <StudioFooter studio={props.studioInfo} />
          <UnsubscribeFooter unsubscribeUrl={props.unsubscribeUrl} />
        </Container>
      </Body>
    </Html>
  );
}
