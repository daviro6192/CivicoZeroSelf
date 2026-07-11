import * as React from 'react';
import { Heading, Text, Hr, Section } from '@react-email/components';
import { BaseEmail } from './_base-layout';
import { styles, palette, fonts, radius } from './_styles';

export interface ContactNotificationProps {
  senderName: string;
  senderEmail: string;
  message: string;
}

const label: React.CSSProperties = {
  fontFamily: fonts.sans,
  fontSize: '11px',
  color: palette.gray[500],
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  margin: '0 0 4px 0',
};

const value: React.CSSProperties = {
  fontSize: '14px',
  color: palette.gray[800],
  margin: '0 0 16px 0',
  lineHeight: '20px',
};

const messageBox: React.CSSProperties = {
  ...value,
  backgroundColor: palette.gray[50],
  borderRadius: radius.lg,
  padding: '16px',
  whiteSpace: 'pre-wrap',
};

const brand: React.CSSProperties = {
  fontFamily: fonts.sans,
  fontSize: '11px',
  color: palette.gray[400],
  textAlign: 'center',
  margin: '12px 0 0 0',
};

export function ContactNotification({
  senderName,
  senderEmail,
  message,
}: ContactNotificationProps): React.ReactElement {
  return (
    <BaseEmail preview={`Nuovo contatto dal sito CivicoZero da ${senderName}`}>
      <Heading style={styles.heading}>Nuovo messaggio dal form contatti</Heading>

      <Section>
        <Text style={label}>Nome</Text>
        <Text style={value}>{senderName}</Text>

        <Text style={label}>Email</Text>
        <Text style={value}>{senderEmail}</Text>

        <Text style={label}>Messaggio</Text>
        <Text style={messageBox}>{message}</Text>
      </Section>

      <Hr style={styles.divider} />
      <Text style={brand}>
        <strong style={{ color: palette.gray[500], fontWeight: 600 }}>CivicoZero</strong> · form contatti
      </Text>
    </BaseEmail>
  );
}
