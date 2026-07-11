import * as React from 'react';
import { type ReactElement } from 'react';
import { formatDate, type RegistroType } from '@civicozero/shared';
import { Document, Page, Text, View, styles, PdfHeader, PdfTable, PdfFooter } from './components';
import { COLORS, FONT_SIZE } from './theme';

interface BuildingData {
  name: string;
  address: string;
  city: string;
  cap: string;
}

export interface RegistroEntry {
  date: Date;
  name: string;
  category: string;
  uploaderName: string;
  notes?: string | null;
}

const REGISTRO_TITLES: Record<RegistroType, string> = {
  verbali: 'Registro dei Verbali Assembleari',
  contabilita: 'Registro di Contabilità',
  nomine: 'Registro di Nomina e Revoca Amministratore',
};

export function RegistroPdfDocument({
  type,
  building,
  rows,
  studioName,
}: {
  type: RegistroType;
  building: BuildingData;
  rows: RegistroEntry[];
  studioName: string;
}): ReactElement {
  const generated = formatDate(new Date().toISOString());
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <PdfHeader
          title={REGISTRO_TITLES[type]}
          subtitle={`${building.name} — ${building.address}, ${building.cap} ${building.city}`}
          metaLabel="Art. 1130 n.7 c.c."
          metaValue={building.name}
        />
        {rows.length === 0 ? (
          <Text style={{ fontSize: FONT_SIZE.sm, color: COLORS.muted, fontStyle: 'italic' }}>
            Nessun documento registrato.
          </Text>
        ) : (
          <PdfTable
            columns={[
              { label: 'N.', width: 5 },
              { label: 'Data', width: 12 },
              { label: 'Oggetto', width: 40 },
              { label: 'Categoria', width: 18 },
              { label: 'A cura di', width: 25 },
            ]}
            rows={rows.map((r, i) => [
              String(i + 1),
              formatDate(r.date.toISOString()),
              r.name,
              r.category,
              r.uploaderName,
            ])}
          />
        )}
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
