import * as React from 'react';
import { type ReactElement } from 'react';
import { Text, View } from './components';
import { COLORS, FONT_SIZE, SPACING } from './theme';

const sigStyles = {
  row: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, marginTop: SPACING.lg },
  box: { width: '45%' as const },
  line: { borderTopWidth: 1, borderTopColor: COLORS.muted, marginTop: 30, paddingTop: SPACING.xs },
  label: { fontSize: FONT_SIZE.xs, color: COLORS.muted },
};

// minutes are a private deed: chair and secretary must sign them (art. 1136 c.c.)
export function SignatureBlock({ president, secretary }: { president?: string; secretary?: string }): ReactElement {
  return (
    <View style={sigStyles.row} wrap={false}>
      <View style={sigStyles.box}>
        <View style={sigStyles.line}>
          <Text style={sigStyles.label}>Il Presidente{president ? ` — ${president}` : ''}</Text>
        </View>
      </View>
      <View style={sigStyles.box}>
        <View style={sigStyles.line}>
          <Text style={sigStyles.label}>Il Segretario{secretary ? ` — ${secretary}` : ''}</Text>
        </View>
      </View>
    </View>
  );
}
