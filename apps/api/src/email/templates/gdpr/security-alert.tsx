import * as React from 'react';
import { Heading, Text } from '@react-email/components';
import { BaseEmail } from '../_base-layout';
import { styles, palette, radius } from '../_styles';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface SecurityAlertProps {
  eventType: string;
  eventAt: string;
  ipAddress?: string;
  userAgent?: string;
  supportUrl: string;
  studioInfo?: StudioFooterInfo;
}

const detailsBox: React.CSSProperties = {
  backgroundColor: palette.gray[50],
  borderRadius: radius.lg,
  padding: '12px 16px',
  margin: '12px 0 16px 0',
  fontSize: '13px',
  color: palette.gray[700],
  lineHeight: '20px',
};

const warningBox: React.CSSProperties = {
  backgroundColor: palette.destructive[50],
  border: `1px solid ${palette.destructive[500]}`,
  borderRadius: radius.lg,
  padding: '16px',
  margin: '16px 0',
  fontSize: '14px',
  color: palette.gray[800],
  lineHeight: '20px',
};

export function SecurityAlert({
  eventType,
  eventAt,
  ipAddress,
  userAgent,
  supportUrl,
  studioInfo,
}: SecurityAlertProps): React.ReactElement {
  return (
    <BaseEmail preview={`Avviso di sicurezza: ${eventType}`}>
      <Heading style={styles.heading}>Avviso di sicurezza</Heading>
      <Text style={styles.paragraph}>
        Ti informiamo che sul tuo account CivicoZero e avvenuto questo evento: <strong>{eventType}</strong>.
      </Text>

      <Text style={detailsBox}>
        Data: <strong>{eventAt}</strong>
        {ipAddress && (
          <>
            <br />
            IP: <strong>{ipAddress}</strong>
          </>
        )}
        {userAgent && (
          <>
            <br />
            Dispositivo: <strong>{userAgent}</strong>
          </>
        )}
      </Text>

      <Text style={warningBox}>
        <strong>Se non sei stato tu</strong>, contatta subito il supporto e cambia la password. Il tuo account potrebbe
        essere compromesso.
      </Text>

      <Text style={styles.paragraph}>
        Per richiedere assistenza o bloccare l&apos;account, scrivi a: <strong>{supportUrl}</strong>.
      </Text>

      <StudioFooter studio={studioInfo} />
    </BaseEmail>
  );
}
