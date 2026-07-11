import * as React from 'react';
import { Heading, Text, Hr } from '@react-email/components';
import { BaseEmail } from './_base-layout';
import { styles, palette, fonts } from './_styles';

export interface ContactConfirmationProps {
  name: string;
}

const brand: React.CSSProperties = {
  fontFamily: fonts.sans,
  fontSize: '11px',
  color: palette.gray[400],
  textAlign: 'center',
  margin: '12px 0 0 0',
};

export function ContactConfirmation({ name }: ContactConfirmationProps): React.ReactElement {
  return (
    <BaseEmail preview="Abbiamo ricevuto il tuo messaggio">
      <Heading style={styles.heading}>Ciao {name},</Heading>
      <Text style={styles.paragraph}>
        abbiamo ricevuto il tuo messaggio e ti risponderemo al più presto. Grazie per aver contattato CivicoZero.
      </Text>
      <Text style={styles.paragraph}>Il team CivicoZero</Text>

      <Hr style={styles.divider} />
      <Text style={brand}>
        <strong style={{ color: palette.gray[500], fontWeight: 600 }}>CivicoZero</strong> · email automatica
      </Text>
    </BaseEmail>
  );
}
