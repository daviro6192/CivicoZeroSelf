'use client';

import { type ReactElement } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { DatePicker } from '@/components/ui/date-picker';

interface FiscalConfigValues {
  revisoreObbligatorio: boolean;
  cciaaDepositDate: string;
  cciaaDepositOutcome: string;
  dedicatedAccountVerified: boolean;
}

interface FiscalConfigFieldsProps {
  values: FiscalConfigValues;
  onOutcomeChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onDateChange: (value: string) => void;
  onVerifiedChange: (checked: boolean) => void;
}

export function FiscalConfigFields({
  values,
  onOutcomeChange,
  onDateChange,
  onVerifiedChange,
}: FiscalConfigFieldsProps): ReactElement {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-medium">Adempimenti fiscali</h3>
        {values.revisoreObbligatorio && <Badge variant="destructive">Revisore obbligatorio</Badge>}
      </div>
      {values.revisoreObbligatorio && (
        <p className="text-xs text-muted-foreground">
          Attivato automaticamente: il condominio supera le 20 unità immobiliari distinte.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="cciaaDepositDate">Data deposito telematico CCIAA</Label>
          <DatePicker id="cciaaDepositDate" value={values.cciaaDepositDate} onChange={onDateChange} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cciaaDepositOutcome">Esito deposito CCIAA</Label>
          <Input
            id="cciaaDepositOutcome"
            value={values.cciaaDepositOutcome}
            onChange={onOutcomeChange}
            placeholder="Es. depositato con esito positivo"
            maxLength={200}
          />
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-md border p-3">
        <div className="space-y-0.5">
          <Label htmlFor="dedicatedAccountVerified">Conto corrente dedicato verificato</Label>
          <p className="text-xs text-muted-foreground">
            Esclusività del conto corrente intestato al condominio verificata.
          </p>
        </div>
        <Switch
          id="dedicatedAccountVerified"
          checked={values.dedicatedAccountVerified}
          onCheckedChange={onVerifiedChange}
        />
      </div>
    </div>
  );
}
