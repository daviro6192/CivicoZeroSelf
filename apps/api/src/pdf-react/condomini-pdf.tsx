import * as React from 'react';
import { type ReactElement } from 'react';
import { StyleSheet } from '@react-pdf/renderer';
import { formatDate } from '@civicozero/shared';
import { Document, Page, Text, View, styles, PdfHeader, PdfFooter } from './components';
import { COLORS, FONT_SIZE, SPACING } from './theme';

interface BuildingData {
  name: string;
  address: string;
  city: string;
  cap: string;
  cf?: string | null;
}

export interface CondominoExportRow {
  lastName: string;
  firstName: string;
  codiceFiscale?: string | null;
  dateOfBirth?: string | null;
  placeOfBirth?: string | null;
  residenza?: string | null;
  titolo?: string | null;
  unitNumber: string;
  millesimi: number;
}

const rowStyles = StyleSheet.create({
  headerBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: 4,
    marginTop: SPACING.xs,
  },
  headerCell: {
    fontSize: FONT_SIZE.xs,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.primary,
  },
  row: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  rowDetail: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  num: {
    width: '4%',
    fontSize: FONT_SIZE.xs,
    color: COLORS.muted,
  },
  name: {
    width: '34%',
    fontSize: FONT_SIZE.sm,
    fontFamily: 'Helvetica-Bold',
  },
  cf: {
    width: '34%',
    fontSize: FONT_SIZE.xs,
    color: COLORS.muted,
  },
  unit: {
    width: '14%',
    fontSize: FONT_SIZE.xs,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'right',
  },
  mill: {
    width: '14%',
    fontSize: FONT_SIZE.xs,
    fontFamily: 'Helvetica-Bold',
    textAlign: 'right',
  },
  detailLabel: {
    fontSize: FONT_SIZE.xxs,
    color: COLORS.muted,
    textTransform: 'uppercase',
  },
  detailNascita: {
    width: '32%',
    fontSize: FONT_SIZE.xs,
    paddingLeft: '4%',
  },
  detailResidenza: {
    width: '40%',
    fontSize: FONT_SIZE.xs,
  },
  detailTitolo: {
    width: '28%',
    fontSize: FONT_SIZE.xs,
    textAlign: 'right',
  },
});

function CondominoRow({ r, index }: { r: CondominoExportRow; index: number }): ReactElement {
  const dataNascita = r.dateOfBirth ? formatDate(r.dateOfBirth) : '';
  const luogoNascita = r.placeOfBirth ?? '';
  const parts = [dataNascita, luogoNascita ? `a ${luogoNascita}` : ''].filter(Boolean);
  const nascita = parts.length > 0 ? parts.join(' ') : '-';
  return (
    <View style={rowStyles.row} wrap={false}>
      <View style={rowStyles.rowTop}>
        <Text style={rowStyles.num}>{String(index)}</Text>
        <Text style={rowStyles.name}>
          {r.lastName} {r.firstName}
        </Text>
        <Text style={rowStyles.cf}>{r.codiceFiscale ?? '-'}</Text>
        <Text style={rowStyles.unit}>Unità {r.unitNumber}</Text>
        <Text style={rowStyles.mill}>{String(r.millesimi)} mill.</Text>
      </View>
      <View style={rowStyles.rowDetail}>
        <Text style={rowStyles.detailNascita}>
          <Text style={rowStyles.detailLabel}>Nato </Text>
          {nascita}
        </Text>
        <Text style={rowStyles.detailResidenza}>
          <Text style={rowStyles.detailLabel}>Residenza </Text>
          {r.residenza ?? '-'}
        </Text>
        <Text style={rowStyles.detailTitolo}>
          <Text style={rowStyles.detailLabel}>Titolo </Text>
          {r.titolo ?? '-'}
        </Text>
      </View>
    </View>
  );
}

export function CondominiPdfDocument({
  building,
  rows,
  studioName,
}: {
  building: BuildingData;
  rows: CondominoExportRow[];
  studioName: string;
}): ReactElement {
  const generated = formatDate(new Date().toISOString());
  const subtitle = building.cf
    ? `${building.address}, ${building.cap} ${building.city} — C.F. ${building.cf}`
    : `${building.address}, ${building.cap} ${building.city}`;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <PdfHeader
          title="Registro Anagrafe Condominiale"
          subtitle={subtitle}
          metaLabel="Art. 1130 n.6 c.c."
          metaValue={building.name}
        />
        <View style={rowStyles.headerBar} fixed>
          <Text style={[rowStyles.headerCell, { width: '4%' }]}>N.</Text>
          <Text style={[rowStyles.headerCell, { width: '34%' }]}>Cognome e Nome</Text>
          <Text style={[rowStyles.headerCell, { width: '34%' }]}>Cod. Fiscale</Text>
          <Text style={[rowStyles.headerCell, { width: '14%', textAlign: 'right' }]}>Unità</Text>
          <Text style={[rowStyles.headerCell, { width: '14%', textAlign: 'right' }]}>Mill.</Text>
        </View>
        {rows.map((r, i) => (
          <CondominoRow key={i} r={r} index={i + 1} />
        ))}
        <PdfFooter left={`Generato il ${generated} — ${studioName}`} />
        <View
          style={{
            position: 'absolute',
            bottom: 18,
            right: 0,
            left: 0,
            alignItems: 'center',
            fontSize: 8,
            color: '#64748B',
          }}
          fixed
        >
          <Text render={({ pageNumber, totalPages }) => `${String(pageNumber)} / ${String(totalPages)}`} />
        </View>
      </Page>
    </Document>
  );
}
