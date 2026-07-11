import * as React from 'react';
import { type ReactElement } from 'react';
import { formatDate, formatTime } from '@civicozero/shared';
import { Document, Page, Text, View, styles, PdfHeader, PdfSection, PdfFooter } from './components';
import { COLORS, FONT_SIZE, SPACING } from './theme';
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
}

export interface ConvocationData {
  title: string;
  assemblyType?: string;
  date: string;
  time: string;
  endTime?: string;
  location: string;
  firstCall?: string;
  secondCall?: string;
  agendaItems: AgendaItem[];
  customText?: string;
}

const infoStyles = {
  row: { flexDirection: 'row' as const, marginBottom: SPACING.xs },
  label: { width: 90, fontSize: FONT_SIZE.sm, color: '#6b7280' },
  value: { flex: 1, fontSize: FONT_SIZE.sm, fontFamily: 'Helvetica-Bold' },
  agendaItem: { marginBottom: SPACING.xs },
  agendaTitle: { fontSize: FONT_SIZE.sm, fontFamily: 'Helvetica-Bold' },
  agendaDescription: { fontSize: FONT_SIZE.xs, color: '#6b7280', marginLeft: SPACING.md },
};

function InfoRow({ label, value }: { label: string; value: string }): ReactElement {
  return (
    <View style={infoStyles.row}>
      <Text style={infoStyles.label}>{label}</Text>
      <Text style={infoStyles.value}>{value}</Text>
    </View>
  );
}

function formatDateLongUpper(iso: string): string {
  const parts = new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).formatToParts(new Date(iso));
  const get = (t: string): string => parts.find((p) => p.type === t)?.value ?? '';
  return `${numberToItalianWords(Number(get('day'))).toUpperCase()} ${get('month').toUpperCase()} ${get('year')}`;
}

function ConvocationLegalText({ data }: { data: ConvocationData }): ReactElement {
  const tipo = data.assemblyType === 'straordinaria' ? 'straordinaria' : 'ordinaria';
  const firstDate = data.firstCall ? formatDate(data.firstCall) : formatDate(data.date);
  const firstTime = data.firstCall ? formatTime(data.firstCall) : data.time;
  const intro = `Ai sensi dell'art. 66 disp. att. Cod. Civ. è convocata l'assemblea ${tipo} condominiale a cui la S.V. è invitata che si terrà in prima convocazione il giorno ${firstDate} alle ore ${firstTime} presso ${data.location}`;
  const body = data.secondCall
    ? `${intro}, nel caso non si raggiunga il numero legale, in seconda convocazione il giorno:`
    : `${intro}.`;
  return (
    <View style={{ marginTop: SPACING.sm }}>
      <Text style={{ fontSize: FONT_SIZE.sm, lineHeight: 1.5 }}>{body}</Text>
      {data.secondCall && (
        <Text style={{ fontSize: FONT_SIZE.sm, fontFamily: 'Helvetica-Bold', marginTop: SPACING.xs }}>
          {`${formatDateLongUpper(data.secondCall)} – ALLE ORE ${formatTime(data.secondCall)} PRESSO ${data.location.toUpperCase()}`}
        </Text>
      )}
    </View>
  );
}

export function AssemblyConvocationDocument({
  studio,
  building,
  data,
}: {
  studio: StudioData;
  building: BuildingData;
  data: ConvocationData;
}): ReactElement {
  const tipo = data.assemblyType === 'straordinaria' ? 'Straordinaria' : 'Ordinaria';
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader
          title={`Convocazione Assemblea ${tipo}`}
          subtitle={`${building.name} — ${building.address}, ${building.cap} ${building.city}`}
          metaLabel="Studio"
          metaValue={studio.name}
        />
        <PdfSection title={data.title}>
          <InfoRow
            label="Data"
            value={`${formatDate(data.date)} alle ore ${data.time}${data.endTime ? ` - ${data.endTime}` : ''}`}
          />
          <InfoRow label="Luogo" value={data.location} />
          <ConvocationLegalText data={data} />
        </PdfSection>
        {data.agendaItems.length > 0 && (
          <PdfSection title="Ordine del Giorno">
            {data.agendaItems.map((item) => (
              <View key={item.order} style={infoStyles.agendaItem}>
                <Text style={infoStyles.agendaTitle}>
                  {String(item.order)}. {item.title}
                </Text>
                {item.description && <Text style={infoStyles.agendaDescription}>{item.description}</Text>}
              </View>
            ))}
          </PdfSection>
        )}
        {data.customText && (
          <PdfSection title="Note">
            <Text style={{ fontSize: FONT_SIZE.sm }}>{data.customText}</Text>
          </PdfSection>
        )}
        <View style={{ marginTop: SPACING.lg, alignItems: 'flex-end' }} wrap={false}>
          <View style={{ width: '50%', borderTopWidth: 1, borderTopColor: COLORS.muted, paddingTop: SPACING.xs }}>
            <Text style={{ fontSize: FONT_SIZE.xs, color: COLORS.muted, textAlign: 'center' }}>
              L&apos;Amministratore
            </Text>
            <Text style={{ fontSize: FONT_SIZE.sm, fontFamily: 'Helvetica-Bold', textAlign: 'center' }}>
              {studio.name}
            </Text>
          </View>
        </View>
        <PdfFooter left={`Generato il ${formatDate(new Date().toISOString())}`} />
      </Page>
    </Document>
  );
}
