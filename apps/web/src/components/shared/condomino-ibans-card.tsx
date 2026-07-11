'use client';

import { type ReactElement, useState } from 'react';
import { CreditCard, Eye, EyeOff } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface IbanEntry {
  iban: string;
  label?: string;
}

interface Props {
  ibans: IbanEntry[];
  title?: string;
  emptyText?: string;
}

function maskIban(value: string): string {
  if (value.length <= 4) {
    return '••••';
  }
  return `${value.slice(0, 2)}•• •••• •••• •••• •••• ${value.slice(-4)}`;
}

function IbanRow({ entry }: { entry: IbanEntry }): ReactElement {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 p-3 rounded-lg border bg-background">
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-wide text-muted-foreground font-medium">{entry.label ?? 'IBAN'}</p>
        <p className="font-mono text-sm break-all sm:break-normal">{visible ? entry.iban : maskIban(entry.iban)}</p>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0 shrink-0"
        onClick={() => {
          setVisible((v) => !v);
        }}
        aria-label={visible ? 'Nascondi IBAN' : 'Mostra IBAN'}
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </Button>
    </div>
  );
}

export function CondominoIbansCard({
  ibans,
  title = 'IBAN',
  emptyText = 'Nessun IBAN registrato',
}: Props): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-muted-foreground" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {ibans.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">{emptyText}</p>
        ) : (
          <div className="space-y-2">
            {ibans.map((entry, i) => (
              <IbanRow key={i} entry={entry} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
