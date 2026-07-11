import * as React from 'react';
import { Text, Link } from '@react-email/components';
import { palette, fonts } from './_styles';

export interface UnsubscribeFooterProps {
  unsubscribeUrl?: string;
}

const wrapper: React.CSSProperties = {
  fontFamily: fonts.sans,
  fontSize: '11px',
  color: palette.gray[400],
  textAlign: 'center',
  margin: '16px 0 0 0',
  lineHeight: '16px',
};

const link: React.CSSProperties = {
  color: palette.accent[500],
  textDecoration: 'underline',
};

export function UnsubscribeFooter({ unsubscribeUrl }: UnsubscribeFooterProps): React.ReactElement | null {
  if (!unsubscribeUrl) {
    return null;
  }
  return (
    <Text style={wrapper}>
      <strong style={{ color: palette.gray[500], fontWeight: 600 }}>CivicoZero</strong>
      {' · email automatica · '}
      <Link href={unsubscribeUrl} style={link}>
        Disiscriviti
      </Link>
    </Text>
  );
}
