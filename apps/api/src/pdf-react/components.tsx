import * as React from 'react';
import { type ReactElement, type ReactNode } from 'react';
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer';
import { COLORS, SPACING, FONT_SIZE, PAGE_PADDING } from './theme';

const styles = StyleSheet.create({
  page: {
    paddingTop: PAGE_PADDING,
    paddingBottom: PAGE_PADDING + 24,
    paddingHorizontal: PAGE_PADDING,
    fontSize: FONT_SIZE.base,
    color: COLORS.text,
    lineHeight: 1.5,
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.primary,
  },
  brand: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.primary,
    letterSpacing: 1,
    fontFamily: 'Helvetica-Bold',
    marginBottom: SPACING.xxs,
  },
  title: { fontSize: FONT_SIZE.xl, fontFamily: 'Helvetica-Bold', color: COLORS.text },
  subtitle: { fontSize: FONT_SIZE.xs, color: COLORS.muted, marginTop: SPACING.xxs },
  meta: { fontSize: FONT_SIZE.xs, color: COLORS.muted, textAlign: 'right' },
  metaValue: { fontSize: FONT_SIZE.sm, fontFamily: 'Helvetica-Bold', color: COLORS.text, marginTop: SPACING.xxs },
  section: { marginBottom: SPACING.lg },
  sectionTitle: {
    fontSize: FONT_SIZE.md,
    fontFamily: 'Helvetica-Bold',
    color: COLORS.primary,
    marginBottom: SPACING.sm,
    paddingBottom: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  kvLabel: { color: COLORS.muted, fontSize: FONT_SIZE.sm },
  kvValue: { fontFamily: 'Helvetica-Bold', fontSize: FONT_SIZE.sm },
  table: { marginTop: SPACING.xs },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryLight,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderRadius: 4,
  },
  tableHeaderCell: { fontSize: FONT_SIZE.xs, fontFamily: 'Helvetica-Bold', color: COLORS.primary },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  tableCell: { fontSize: FONT_SIZE.xs },
  tableTotalRow: {
    flexDirection: 'row',
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
    backgroundColor: COLORS.surfaceMuted,
    marginTop: SPACING.xs,
  },
  tableTotalCell: { fontSize: FONT_SIZE.xs, fontFamily: 'Helvetica-Bold' },
  notes: { fontSize: FONT_SIZE.xs, color: COLORS.muted, lineHeight: 1.6 },
  footer: {
    position: 'absolute',
    bottom: 18,
    left: PAGE_PADDING,
    right: PAGE_PADDING,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: FONT_SIZE.xxs,
    color: COLORS.muted,
  },
});

interface PdfHeaderProps {
  title: string;
  subtitle?: string;
  metaLabel?: string;
  metaValue?: string;
}

export function PdfHeader({ title, subtitle, metaLabel, metaValue }: PdfHeaderProps): ReactElement {
  return (
    <View style={styles.header}>
      <View>
        <Text style={styles.brand}>CIVICOZERO</Text>
        <Text style={styles.title}>{title}</Text>
        {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      </View>
      {metaLabel && metaValue && (
        <View>
          <Text style={styles.meta}>{metaLabel}</Text>
          <Text style={styles.metaValue}>{metaValue}</Text>
        </View>
      )}
    </View>
  );
}

export function PdfSection({ title, children }: { title: string; children: ReactNode }): ReactElement {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export function PdfKeyValue({ label, value, bold }: { label: string; value: string; bold?: boolean }): ReactElement {
  return (
    <View style={styles.kvRow}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={[styles.kvValue, bold ? { color: COLORS.primary } : {}]}>{value}</Text>
    </View>
  );
}

interface PdfTableProps {
  columns: { label: string; width: number; align?: 'left' | 'right' }[];
  rows: string[][];
  total?: string[];
}

export function PdfTable({ columns, rows, total }: PdfTableProps): ReactElement {
  return (
    <View style={styles.table}>
      <View style={styles.tableHeader}>
        {columns.map((c, i) => (
          <Text
            key={i}
            style={[styles.tableHeaderCell, { width: `${String(c.width)}%`, textAlign: c.align ?? 'left' }]}
          >
            {c.label}
          </Text>
        ))}
      </View>
      {rows.map((row, ri) => (
        <View key={ri} style={styles.tableRow}>
          {row.map((cell, ci) => (
            <Text
              key={ci}
              style={[
                styles.tableCell,
                { width: `${String(columns[ci]?.width ?? 25)}%`, textAlign: columns[ci]?.align ?? 'left' },
              ]}
            >
              {cell}
            </Text>
          ))}
        </View>
      ))}
      {total && (
        <View style={styles.tableTotalRow}>
          {total.map((cell, ci) => (
            <Text
              key={ci}
              style={[
                styles.tableTotalCell,
                { width: `${String(columns[ci]?.width ?? 25)}%`, textAlign: columns[ci]?.align ?? 'left' },
              ]}
            >
              {cell}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

export function PdfFooter({ left, right }: { left: string; right?: string }): ReactElement {
  return (
    <View style={styles.footer} fixed>
      <Text>{left}</Text>
      {right && <Text>{right}</Text>}
    </View>
  );
}

export function PdfNotes({ children }: { children: ReactNode }): ReactElement {
  return <Text style={styles.notes}>{children}</Text>;
}

export { Document, Page, Text, View, styles };
