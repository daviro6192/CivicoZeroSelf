import * as React from 'react';
import { Heading, Text } from '@react-email/components';
import { BaseEmail } from '../_base-layout';
import { styles } from '../_styles';
import { StudioFooter, StudioFooterInfo } from '../studio-footer';

export interface GdprConsentRevokedProps {
  consentType: string;
  revokedAt: string;
  studioInfo?: StudioFooterInfo;
}

export function GdprConsentRevoked({
  consentType,
  revokedAt,
  studioInfo,
}: GdprConsentRevokedProps): React.ReactElement {
  return (
    <BaseEmail preview="Conferma revoca consenso">
      <Heading style={styles.heading}>Consenso revocato</Heading>
      <Text style={styles.paragraph}>
        Confermiamo la revoca del tuo consenso <strong>{consentType}</strong>, registrata il{' '}
        <strong>{revokedAt}</strong>.
      </Text>
      <Text style={styles.paragraph}>
        Ai sensi dell&apos;art. 7 del GDPR hai sempre il diritto di revocare i consensi in qualsiasi momento. Il
        trattamento dei tuoi dati basato su questo consenso è stato interrotto. Eventuali trattamenti basati su altre
        basi giuridiche (esecuzione del contratto, obblighi di legge) proseguono.
      </Text>

      <StudioFooter studio={studioInfo} />
    </BaseEmail>
  );
}
