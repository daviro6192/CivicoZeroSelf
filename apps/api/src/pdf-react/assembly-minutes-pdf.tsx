import * as React from 'react';
import { type ReactElement } from 'react';
import { formatDate } from '@civicozero/shared';
import { Document, Page, Text, View, styles, PdfHeader, PdfFooter, PdfTable } from './components';
import { COLORS, FONT_SIZE, SPACING } from './theme';
import { SignatureBlock } from './assembly-pdf-signature';
import { numberToItalianWords } from './number-to-words';

interface StudioData {
  name: string;
}

interface BuildingData {
  name: string;
  address: string;
  city: string;
  cap: string;
}

interface AgendaItem {
  order: number;
  title: string;
  description?: string | null;
  discussion?: string | null;
  addedDuringSession?: boolean;
}

interface ParticipantData {
  name: string;
  millesimi: number;
  present: boolean;
  delegation?: string;
}

interface ResolutionData {
  title: string;
  approved: boolean;
  votesFor: number;
  votesAgainst: number;
  majorityType: string;
  description?: string;
}

export interface MinutesData {
  title: string;
  assemblyType?: string;
  protocolNumber?: number;
  protocolYear?: number;
  date: string;
  time: string;
  endTime?: string;
  location: string;
  convocation: string;
  quorumReached: boolean;
  presentMillesimi: number;
  totalMillesimi: number;
  president?: string;
  secretary?: string;
  agendaItems: AgendaItem[];
  participants: ParticipantData[];
  resolutions: ResolutionData[];
  customText?: string;
}

const notaryStyles = {
  protocol: {
    textAlign: 'right' as const,
    fontSize: FONT_SIZE.sm,
    fontFamily: 'Helvetica-Bold',
    marginBottom: SPACING.sm,
  },
  docTitle: { fontSize: FONT_SIZE.md, fontFamily: 'Helvetica-Bold', marginBottom: SPACING.md },
  para: { fontSize: FONT_SIZE.sm, lineHeight: 1.6, marginBottom: SPACING.sm, textAlign: 'justify' as const },
  bold: { fontFamily: 'Helvetica-Bold' },
  totalsRow: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, marginTop: SPACING.xs },
  totalsValue: { fontSize: FONT_SIZE.sm, fontFamily: 'Helvetica-Bold' },
  odgTitle: {
    fontSize: FONT_SIZE.sm,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'center' as const,
    marginVertical: SPACING.sm,
  },
  odgItem: { fontSize: FONT_SIZE.sm, fontFamily: 'Helvetica-Bold', marginBottom: SPACING.xxs },
  bodyTitle: { fontSize: FONT_SIZE.sm, fontFamily: 'Helvetica-Bold', marginTop: SPACING.sm, marginBottom: SPACING.xs },
};

const resolutionStyles = {
  title: { fontSize: FONT_SIZE.sm, fontFamily: 'Helvetica-Bold', marginTop: SPACING.xs },
  detail: { fontSize: FONT_SIZE.xs, color: COLORS.muted, marginLeft: SPACING.sm },
  note: { fontSize: FONT_SIZE.xs, marginLeft: SPACING.sm, marginTop: 1 },
  approved: { color: COLORS.success, fontFamily: 'Helvetica-Bold' },
  rejected: { color: COLORS.destructive, fontFamily: 'Helvetica-Bold' },
};

function dateTitleUpper(iso: string): string {
  return new Date(iso)
    .toLocaleDateString('it-IT', { timeZone: 'Europe/Rome', day: 'numeric', month: 'long', year: 'numeric' })
    .toUpperCase();
}

function dateInWords(iso: string): { day: string; month: string; year: string } {
  const parts = new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).formatToParts(new Date(iso));
  const get = (t: string): string => parts.find((p) => p.type === t)?.value ?? '';
  return {
    day: numberToItalianWords(Number(get('day'))).toUpperCase(),
    month: get('month').toUpperCase(),
    year: numberToItalianWords(Number(get('year'))).toUpperCase(),
  };
}

function MinutesTitle({ data, buildingName }: { data: MinutesData; buildingName: string }): ReactElement {
  const tipo = data.assemblyType === 'straordinaria' ? 'STRAORDINARIA' : 'ORDINARIA';
  const protocol =
    data.protocolNumber !== undefined
      ? `N° ${String(data.protocolNumber)}${data.protocolYear ? `/${String(data.protocolYear)}` : ''}`
      : '';
  return (
    <View>
      {protocol !== '' && <Text style={notaryStyles.protocol}>{protocol}</Text>}
      <Text style={notaryStyles.docTitle}>
        VERBALE ASSEMBLEA {tipo} DEL GIORNO {dateTitleUpper(data.date)} – {buildingName.toUpperCase()}
      </Text>
    </View>
  );
}

function MinutesOpening({ data }: { data: MinutesData }): ReactElement {
  const { day, month, year } = dateInWords(data.date);
  const conv = data.convocation === 'second' ? 'seconda' : 'prima';
  const tipo = data.assemblyType === 'straordinaria' ? 'straordinaria' : 'ordinaria';
  return (
    <Text style={notaryStyles.para}>
      Il giorno <Text style={notaryStyles.bold}>{day}</Text> del mese di <Text style={notaryStyles.bold}>{month}</Text>{' '}
      dell&apos;anno <Text style={notaryStyles.bold}>{year}</Text> alle ore{' '}
      <Text style={notaryStyles.bold}>{data.time}</Text> presso {data.location} si è riunita in {conv} convocazione
      l&apos;Assemblea {tipo} dei Condomini.
    </Text>
  );
}

function formatMillesimi(n: number): string {
  return n.toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function presenceRow(p: ParticipantData, index: number): string[] {
  let stato = 'Assente';
  if (p.delegation) {
    stato = `Delega a ${p.delegation}`;
  } else if (p.present) {
    stato = 'Presente';
  }
  return [String(index + 1), p.name, formatMillesimi(p.millesimi), stato];
}

function MinutesPresence({ data }: { data: MinutesData }): ReactElement {
  const titolari = data.participants.filter((p) => p.millesimi > 0);
  return (
    <View>
      <Text style={notaryStyles.para}>Sono presenti o rappresentati per delega i Signori Condomini:</Text>
      <PdfTable
        columns={[
          { label: 'Cod', width: 8 },
          { label: 'Nominativo', width: 44 },
          { label: 'Millesimi', width: 20 },
          { label: 'Presenza / Delega', width: 28 },
        ]}
        rows={titolari.map(presenceRow)}
      />
      <View style={notaryStyles.totalsRow}>
        <Text>Totale millesimi</Text>
        <Text style={notaryStyles.totalsValue}>{formatMillesimi(data.totalMillesimi)}</Text>
      </View>
      <View style={notaryStyles.totalsRow}>
        <Text>Totale millesimi presenti</Text>
        <Text style={notaryStyles.totalsValue}>{formatMillesimi(data.presentMillesimi)}</Text>
      </View>
    </View>
  );
}

function MinutesConstitution({ data }: { data: MinutesData }): ReactElement {
  const titolari = data.participants.filter((p) => p.millesimi > 0);
  const presentHeads = titolari.filter((p) => p.present || p.delegation).length;
  const costituita = data.quorumReached
    ? 'validamente costituita'
    : 'NON validamente costituita per mancato raggiungimento del numero legale';
  return (
    <View>
      <Text style={notaryStyles.para}>
        Vengono eletti a Presidente <Text style={notaryStyles.bold}>{data.president ?? '________'}</Text> e a Segretario{' '}
        <Text style={notaryStyles.bold}>{data.secretary ?? '________'}</Text>.
      </Text>
      <Text style={notaryStyles.para}>
        Il Presidente, essendo intervenuti o rappresentati per delega n. {String(presentHeads)} condomini su un totale
        di n. {String(titolari.length)} per complessivi millesimi {formatMillesimi(data.presentMillesimi)} del valore
        totale, ai sensi dell&apos;art. 1136 c.c. dichiara {costituita} l&apos;assemblea ed apre la discussione sul
        seguente
      </Text>
      <Text style={notaryStyles.odgTitle}>ORDINE DEL GIORNO</Text>
      {[...data.agendaItems]
        .sort((a, b) => a.order - b.order)
        .map((item) => (
          <Text key={item.order} style={notaryStyles.odgItem}>
            {String(item.order)}. {item.title}
          </Text>
        ))}
    </View>
  );
}

function MinutesDiscussionBody({ items }: { items: AgendaItem[] }): ReactElement | null {
  const withText = [...items].filter((i) => i.discussion).sort((a, b) => a.order - b.order);
  if (withText.length === 0) {
    return null;
  }
  return (
    <View style={{ marginTop: SPACING.sm }}>
      {withText.map((item) => (
        <Text key={item.order} style={notaryStyles.para}>
          <Text style={notaryStyles.bold}>
            Punto {String(item.order)} - {item.title}:{' '}
          </Text>
          {item.discussion}
        </Text>
      ))}
    </View>
  );
}

function ResolutionsList({ resolutions }: { resolutions: ResolutionData[] }): ReactElement {
  return (
    <View>
      {resolutions.map((r, i) => (
        <View key={i}>
          <Text style={resolutionStyles.title}>
            {r.title}{' '}
            <Text style={r.approved ? resolutionStyles.approved : resolutionStyles.rejected}>
              {r.approved ? 'APPROVATA' : 'RESPINTA'}
            </Text>
          </Text>
          <Text style={resolutionStyles.detail}>
            Voti: {String(r.votesFor)} favorevoli, {String(r.votesAgainst)} contrari ({r.majorityType})
          </Text>
          {r.description && <Text style={resolutionStyles.note}>{r.description}</Text>}
        </View>
      ))}
    </View>
  );
}

export function AssemblyMinutesDocument({
  studio,
  building,
  data,
}: {
  studio: StudioData;
  building: BuildingData;
  data: MinutesData;
}): ReactElement {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader
          title="Verbale di Assemblea"
          subtitle={`${building.name} — ${building.address}, ${building.cap} ${building.city}`}
          metaLabel="Studio"
          metaValue={studio.name}
        />
        <MinutesTitle data={data} buildingName={building.name} />
        <MinutesOpening data={data} />
        <MinutesPresence data={data} />
        <MinutesConstitution data={data} />
        <MinutesDiscussionBody items={data.agendaItems} />
        {data.resolutions.length > 0 && (
          <View style={{ marginTop: SPACING.sm }}>
            <Text style={notaryStyles.bodyTitle}>Deliberazioni</Text>
            <ResolutionsList resolutions={data.resolutions} />
          </View>
        )}
        {data.customText && <Text style={notaryStyles.para}>{data.customText}</Text>}
        {data.endTime && (
          <Text style={[notaryStyles.para, { marginTop: SPACING.md }]}>
            Esauriti gli argomenti all&apos;ordine del giorno, l&apos;assemblea si chiude alle ore{' '}
            <Text style={notaryStyles.bold}>{data.endTime}</Text>.
          </Text>
        )}
        <SignatureBlock president={data.president} secretary={data.secretary} />
        <PdfFooter left={`Generato il ${formatDate(new Date().toISOString())}`} />
      </Page>
    </Document>
  );
}
