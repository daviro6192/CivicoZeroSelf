'use client';

import { type ReactElement, type ChangeEvent } from 'react';
import { Download, Upload, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { FormField } from '@/components/ui/form-field';
import {
  type ColumnMapping,
  type FieldKey,
  type MappedRow,
  type ParsedFile,
  FIELD_LABELS,
  REQUIRED_FIELDS,
  OPTIONAL_FIELDS,
  downloadTemplate,
} from './_wizard-lib';

interface Building {
  id: string;
  name: string;
}

const fmt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);

export function Step1Upload({
  buildings,
  buildingId,
  onBuildingChange,
  onFileChange,
  parsedFile,
}: {
  buildings: Building[];
  buildingId: string;
  onBuildingChange: (id: string) => void;
  onFileChange: (file: File | null) => void;
  parsedFile: ParsedFile | null;
}): ReactElement {
  const handleFile = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0] ?? null;
    onFileChange(file);
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>1. Seleziona immobile e carica file</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <FormField label="Immobile di destinazione">
          <Select value={buildingId} onValueChange={onBuildingChange}>
            <SelectTrigger>
              <SelectValue placeholder="Seleziona un immobile" />
            </SelectTrigger>
            <SelectContent>
              {buildings.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <div className="flex items-center gap-3 p-4 rounded-xl bg-muted/40 border border-dashed">
          <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium">Template di esempio</p>
            <p className="text-xs text-muted-foreground">Scarica il file template con le colonne attese.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              downloadTemplate();
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            Scarica
          </Button>
        </div>
        <FormField label="File CSV o XLSX" htmlFor="import-file">
          <input
            id="import-file"
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFile}
            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
          />
          {parsedFile && (
            <p className="text-xs text-muted-foreground flex items-center gap-2 mt-2">
              <Upload className="h-3 w-3" />
              {parsedFile.fileName} - {parsedFile.rows.length} righe, {parsedFile.headers.length} colonne
            </p>
          )}
        </FormField>
      </CardContent>
    </Card>
  );
}

function MappingRow({
  field,
  required,
  headers,
  value,
  onChange,
}: {
  field: FieldKey;
  required: boolean;
  headers: string[];
  value: string | undefined;
  onChange: (v: string | undefined) => void;
}): ReactElement {
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {FIELD_LABELS[field]}
        {required && <Badge variant="outline">obbligatorio</Badge>}
      </Label>
      <Select
        value={value ?? ''}
        onValueChange={(v) => {
          onChange(v === '__none__' ? undefined : v);
        }}
      >
        <SelectTrigger>
          <SelectValue placeholder="Non mappato" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__none__">Non mappato</SelectItem>
          {headers.map((h) => (
            <SelectItem key={h} value={h}>
              {h}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function Step2Mapping({
  parsedFile,
  mapping,
  onMappingChange,
}: {
  parsedFile: ParsedFile;
  mapping: ColumnMapping;
  onMappingChange: (field: FieldKey, col: string | undefined) => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>2. Mappa le colonne</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">Associa ogni campo alla colonna corrispondente nel file.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {REQUIRED_FIELDS.map((f) => (
            <MappingRow
              key={f}
              field={f}
              required
              headers={parsedFile.headers}
              value={mapping[f]}
              onChange={(v) => {
                onMappingChange(f, v);
              }}
            />
          ))}
          {OPTIONAL_FIELDS.map((f) => (
            <MappingRow
              key={f}
              field={f}
              required={false}
              headers={parsedFile.headers}
              value={mapping[f]}
              onChange={(v) => {
                onMappingChange(f, v);
              }}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

const PREVIEW_COLUMNS: DataListColumn<MappedRow>[] = [
  { header: '#', cell: (r) => <span className="text-xs text-muted-foreground">{r.index + 1}</span> },
  { header: 'Data', cell: (r) => r.item.date },
  { header: 'Descrizione', cell: (r) => <span className="max-w-48 truncate inline-block">{r.item.description}</span> },
  {
    header: 'Importo',
    cell: (r) => <span className="font-mono">{fmt(r.item.amount)}</span>,
    className: 'text-right',
    headerClassName: 'text-right',
  },
  {
    header: 'Tipo',
    cell: (r) => <Badge variant={r.item.type === 'entrata' ? 'secondary' : 'outline'}>{r.item.type}</Badge>,
  },
  {
    header: 'Stato',
    cell: (r) =>
      r.errors.length === 0 ? (
        <Badge variant="secondary">ok</Badge>
      ) : (
        <span className="text-xs text-red-500">{r.errors.join(', ')}</span>
      ),
  },
];

export function Step3Preview({ rows }: { rows: MappedRow[] }): ReactElement {
  const validCount = rows.filter((r) => r.errors.length === 0).length;
  const errorCount = rows.length - validCount;
  return (
    <Card>
      <CardHeader>
        <CardTitle>3. Anteprima dati</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-2 text-emerald-600">
            <CheckCircle2 className="h-4 w-4" /> {validCount} righe valide
          </span>
          {errorCount > 0 && (
            <span className="flex items-center gap-2 text-red-500">
              <AlertCircle className="h-4 w-4" /> {errorCount} con errori
            </span>
          )}
        </div>
        <div className="max-h-[500px] overflow-y-auto">
          <DataList
            data={rows.slice(0, 100)}
            columns={PREVIEW_COLUMNS}
            renderMobile={(r) => (
              <div className={`space-y-1 ${r.errors.length > 0 ? 'border border-red-200 rounded p-2 -m-2' : ''}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm truncate">{r.item.description}</p>
                    <p className="text-xs text-muted-foreground">
                      #{r.index + 1} - {r.item.date}
                    </p>
                  </div>
                  <span className="font-mono text-sm shrink-0">{fmt(r.item.amount)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={r.item.type === 'entrata' ? 'secondary' : 'outline'}>{r.item.type}</Badge>
                  {r.errors.length === 0 ? (
                    <Badge variant="secondary">ok</Badge>
                  ) : (
                    <span className="text-xs text-red-500">{r.errors.join(', ')}</span>
                  )}
                </div>
              </div>
            )}
            rowKey={(r) => String(r.index)}
          />
        </div>
      </CardContent>
    </Card>
  );
}

interface BulkResult {
  totalProcessed: number;
  totalCreated: number;
  totalSkipped: number;
  errors: { rowIndex: number; message: string }[];
}

export function Step4Result({ result, onReset }: { result: BulkResult; onReset: () => void }): ReactElement {
  const success = result.errors.length === 0;
  return (
    <Card>
      <CardHeader>
        <CardTitle>4. Risultato import</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {success ? (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <p className="text-sm font-medium text-emerald-700">
              Import completato: {result.totalCreated} create, {result.totalSkipped} duplicate saltate
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <p className="text-sm font-medium text-amber-700">
                {result.totalCreated} create, {result.totalSkipped} duplicate, {result.errors.length} errori
              </p>
            </div>
            <ul className="text-sm space-y-1">
              {result.errors.map((e) => (
                <li key={e.rowIndex} className="text-muted-foreground">
                  Riga {e.rowIndex + 1}: {e.message}
                </li>
              ))}
            </ul>
          </div>
        )}
        <Button type="button" variant="outline" onClick={onReset}>
          Nuovo import
        </Button>
      </CardContent>
    </Card>
  );
}
