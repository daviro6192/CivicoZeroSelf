import * as React from 'react';
import { Text, Hr } from '@react-email/components';
import { palette, fonts } from './_styles';

export interface StudioFooterInfo {
  name: string;
  piva?: string | null;
  codiceFiscale?: string | null;
  address?: string | null;
  city?: string | null;
  email?: string | null;
  phone?: string | null;
  pec?: string | null;
}

export interface StudioFooterProps {
  studio?: StudioFooterInfo;
}

const divider: React.CSSProperties = {
  borderColor: palette.gray[200],
  margin: '24px 0 16px 0',
};

const sentBy: React.CSSProperties = {
  fontFamily: fonts.sans,
  fontSize: '11px',
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
  color: palette.gray[400],
  textAlign: 'center',
  margin: '0 0 4px 0',
};

const studioName: React.CSSProperties = {
  fontFamily: fonts.display,
  fontSize: '13px',
  fontWeight: 600,
  color: palette.gray[800],
  textAlign: 'center',
  margin: '0 0 6px 0',
  lineHeight: '18px',
};

const meta: React.CSSProperties = {
  fontFamily: fonts.sans,
  fontSize: '11px',
  color: palette.gray[500],
  textAlign: 'center',
  lineHeight: '16px',
  margin: '0 0 2px 0',
};

function joinParts(parts: (string | null | undefined)[]): string {
  return parts.filter((v): v is string => !!v && v.length > 0).join(' · ');
}

export function StudioFooter({ studio }: StudioFooterProps): React.ReactElement | null {
  if (!studio) {
    return null;
  }
  const addressLine = joinParts([
    joinParts([studio.address, studio.city]),
    studio.piva ? `P.IVA ${studio.piva}` : null,
    studio.codiceFiscale && studio.codiceFiscale !== studio.piva ? `C.F. ${studio.codiceFiscale}` : null,
  ]);
  const contactLine = joinParts([studio.email ?? null, studio.phone ?? null, studio.pec ? `PEC ${studio.pec}` : null]);

  return (
    <>
      <Hr style={divider} />
      <Text style={sentBy}>Inviato da</Text>
      <Text style={studioName}>{studio.name}</Text>
      {addressLine && <Text style={meta}>{addressLine}</Text>}
      {contactLine && <Text style={meta}>{contactLine}</Text>}
    </>
  );
}
