'use client';

import { type ReactElement, type ChangeEvent } from 'react';
import { Download, Upload, FileText, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { UNIT_TYPE_LABELS, CONDOMINO_ROLE_LABELS } from '@/lib/enum-labels';
import { UNIT_TYPES, TITOLI } from '@civicozero/shared/types/enums';
import type { BulkCreateBuildingImportResponseDto, BuildingResponseDto } from '@civicozero/shared/dto/buildings';
import { FormField } from '@/components/ui/form-field';
import { FilePicker } from '@/components/shared/file-picker';
import {
  downloadTemplate,
  CONDOMINO_FIELD_LABELS,
  CONDOMINO_REQUIRED_FIELDS,
  CONDOMINO_OPTIONAL_FIELDS,
  UNIT_FIELD_LABELS,
  UNIT_REQUIRED_FIELDS,
  UNIT_OPTIONAL_FIELDS,
  type CondominoColumnMapping,
  type UnitColumnMapping,
  type CondominoFieldKey,
  type UnitFieldKey,
  type MappedCondominoRow,
  type MappedUnitRow,
  type ParsedFile,
  type ParsedSheet,
  type CondominoEditsMap,
  type UnitEditsMap,
} from './_wizard-lib';

const UNIT_TYPE_OPTIONS = UNIT_TYPES.map((t) => ({ value: t, label: UNIT_TYPE_LABELS[t] ?? t }));
const TITOLO_OPTIONS = TITOLI.map((t) => ({ value: t, label: CONDOMINO_ROLE_LABELS[t] ?? t }));
const BOOL_FLAG_OPTIONS = [
  { value: 'si', label: 'Sì' },
  { value: 'no', label: 'No' },
];

function numToStr(n: number | undefined): string {
  return typeof n === 'number' && Number.isFinite(n) ? String(n) : '';
}

// cella di testo editabile in anteprima
function EditCell({
  value,
  onChange,
  placeholder,
  invalid,
  inputMode,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  invalid?: boolean;
  inputMode?: 'text' | 'numeric' | 'email' | 'tel';
}): ReactElement {
  return (
    <Input
      value={value}
      onChange={(e) => {
        onChange(e.target.value);
      }}
      placeholder={placeholder}
      aria-invalid={invalid}
      inputMode={inputMode}
      className="h-8 text-xs min-w-[110px]"
    />
  );
}

// select editabile per i campi enum (tipo unità, titolo)
function EditSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}): ReactElement {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-8 text-xs min-w-[130px]">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// pannello guida: campi obbligatori e regole del file
function ImportGuide(): ReactElement {
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border border-blue-200 bg-blue-50 text-sm text-blue-900">
      <Info className="h-4 w-4 shrink-0 mt-0.5" />
      <div className="space-y-2">
        <p className="font-medium">Come preparare il file</p>
        <ul className="list-disc pl-4 space-y-1 text-xs">
          <li>
            Mantieni i due fogli con i nomi <strong>Unità</strong> e <strong>Condomini</strong> e la riga di
            intestazione: non rinominarli né cancellarli.
          </li>
          <li>
            Campi obbligatori foglio <strong>Unità</strong>: Numero, Piano, Tipo, Superficie (mq), Millesimi.
          </li>
          <li>
            Campi obbligatori foglio <strong>Condomini</strong>: Nome, Cognome, Email (l&apos;email serve come identità,
            è sempre obbligatoria).
          </li>
          <li>Puoi lasciare vuota la colonna numero unità: il condòmino verrà importato senza assegnazione.</li>
          <li>
            Se un&apos;unità ha più proprietari, indica con <strong>si</strong> nella colonna Proprietario principale
            chi è il referente (quello a cui fanno capo i millesimi). Lo stesso vale per più affittuari con la colonna
            Affittuario principale. Con una sola persona puoi lasciare vuoto: diventa principale in automatico.
          </li>
          <li>Trovi righe con errori nell&apos;anteprima? Puoi correggerle direttamente lì, senza rifare il file.</li>
        </ul>
      </div>
    </div>
  );
}

// ===================================================================
// Step 1 — Upload
// ===================================================================

export function Step1Upload({
  buildings,
  buildingId,
  onBuildingChange,
  onFileChange,
  parsedFile,
}: {
  buildings: BuildingResponseDto[];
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
            <p className="text-xs text-muted-foreground">
              File XLSX con due fogli: Unità e Condomini. Puoi compilare entrambi, solo uno, oppure solo i condomini se
              le unità esistono già nell&apos;immobile (i condomini si agganceranno per numero di unità).
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-3 rounded-lg border border-amber-200 bg-amber-50 text-sm text-amber-800">
          <FileText className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            Puoi importare i condomini anche senza assegnarli a un&apos;unità (lascia la colonna numero unità vuota). I
            condomini non assegnati non potranno accedere al portale, non riceveranno rate né comunicazioni finché non
            avrai assegnato loro un&apos;unità.
          </p>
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
        <ImportGuide />

        <FormField label="File XLSX (.xlsx)" htmlFor="import-file">
          <FilePicker
            id="import-file"
            accept=".xlsx,.xls"
            onChange={(files) => {
              const fake = { target: { files } } as unknown as React.ChangeEvent<HTMLInputElement>;
              handleFile(fake);
            }}
          />
          {parsedFile && (
            <div className="text-xs text-muted-foreground mt-2 space-y-1">
              <p className="flex items-center gap-2">
                <Upload className="h-3 w-3" />
                {parsedFile.fileName}
              </p>
              {parsedFile.units && (
                <p>
                  Foglio <strong>Unità</strong>: {parsedFile.units.rows.length} righe, {parsedFile.units.headers.length}{' '}
                  colonne
                </p>
              )}
              {parsedFile.condomini && (
                <p>
                  Foglio <strong>Condomini</strong>: {parsedFile.condomini.rows.length} righe,{' '}
                  {parsedFile.condomini.headers.length} colonne
                </p>
              )}
            </div>
          )}
        </FormField>
      </CardContent>
    </Card>
  );
}

// ===================================================================
// Step 2 — Mapping
// ===================================================================

export function Step2Mapping({
  parsedFile,
  unitMapping,
  condominoMapping,
  onUnitMappingChange,
  onCondominoMappingChange,
}: {
  parsedFile: ParsedFile;
  unitMapping: UnitColumnMapping;
  condominoMapping: CondominoColumnMapping;
  onUnitMappingChange: (field: UnitFieldKey, col: string | undefined) => void;
  onCondominoMappingChange: (field: CondominoFieldKey, col: string | undefined) => void;
}): ReactElement {
  return (
    <div className="space-y-4">
      {parsedFile.units && (
        <MappingSection
          title="2a. Mappa colonne foglio Unità"
          headers={parsedFile.units.headers}
          mapping={unitMapping}
          requiredFields={UNIT_REQUIRED_FIELDS}
          optionalFields={UNIT_OPTIONAL_FIELDS}
          labels={UNIT_FIELD_LABELS}
          onChange={onUnitMappingChange}
        />
      )}
      {parsedFile.condomini && (
        <MappingSection
          title={parsedFile.units ? '2b. Mappa colonne foglio Condomini' : '2. Mappa colonne foglio Condomini'}
          headers={parsedFile.condomini.headers}
          mapping={condominoMapping}
          requiredFields={CONDOMINO_REQUIRED_FIELDS}
          optionalFields={CONDOMINO_OPTIONAL_FIELDS}
          labels={CONDOMINO_FIELD_LABELS}
          onChange={onCondominoMappingChange}
        />
      )}
    </div>
  );
}

interface MappingSectionProps<K extends string> {
  title: string;
  headers: string[];
  mapping: Partial<Record<K, string>>;
  requiredFields: K[];
  optionalFields: K[];
  labels: Record<K, string>;
  onChange: (field: K, col: string | undefined) => void;
}

function MappingSection<K extends string>(props: MappingSectionProps<K>): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{props.title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {props.requiredFields.map((f) => (
            <MappingRow
              key={f}
              label={props.labels[f]}
              required
              headers={props.headers}
              value={props.mapping[f]}
              onChange={(v) => {
                props.onChange(f, v);
              }}
            />
          ))}
          {props.optionalFields.map((f) => (
            <MappingRow
              key={f}
              label={props.labels[f]}
              required={false}
              headers={props.headers}
              value={props.mapping[f]}
              onChange={(v) => {
                props.onChange(f, v);
              }}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function MappingRow({
  label,
  required,
  headers,
  value,
  onChange,
}: {
  label: string;
  required: boolean;
  headers: string[];
  value: string | undefined;
  onChange: (v: string | undefined) => void;
}): ReactElement {
  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-2">
        {label}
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

// ===================================================================
// Step 3 — Preview
// ===================================================================

function MillesimiTotalWarning({ units }: { units: MappedUnitRow[] }): ReactElement | null {
  const validUnits = units.filter((r) => r.errors.length === 0);
  if (validUnits.length === 0) {
    return null;
  }
  const total = validUnits.reduce((acc, r) => acc + r.item.millesimi, 0);
  const off = Math.abs(total - 1000);
  if (off <= 1) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
        <CheckCircle2 className="h-4 w-4" />
        Somma millesimi unità: <strong>{total.toFixed(0)}</strong> (1000 atteso)
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
      <AlertCircle className="h-4 w-4" />
      Somma millesimi unità <strong>{total.toFixed(0)}</strong> diversa da 1000 atteso (scarto {off.toFixed(0)}). Puoi
      procedere ma verifica la ripartizione.
    </div>
  );
}

function UnassignedCondominiWarning({
  condomini,
  units,
}: {
  condomini: MappedCondominoRow[];
  units: MappedUnitRow[];
}): ReactElement | null {
  const validCondomini = condomini.filter((r) => r.errors.length === 0);
  if (validCondomini.length === 0) {
    return null;
  }
  const unitNumbers = new Set(units.map((u) => u.item.number).filter(Boolean));
  const unassigned = validCondomini.filter((c) => {
    const target = (c.item.unitNumber ?? '').trim();
    if (target.length === 0) {
      return true;
    }
    return unitNumbers.size > 0 && !unitNumbers.has(target);
  });
  if (unassigned.length === 0) {
    return null;
  }
  return (
    <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
      <div>
        <strong>{unassigned.length}</strong>{' '}
        {unassigned.length === 1 ? 'condomino non assegnato' : 'condomini non assegnati'} ad alcuna unità. Puoi
        importarli comunque ma non potranno accedere al portale finché non avrai assegnato loro un&apos;unità.
      </div>
    </div>
  );
}

export function Step3Preview({
  units,
  condomini,
  unitEdits,
  condominoEdits,
  onEditUnit,
  onEditCondomino,
}: {
  units: MappedUnitRow[];
  condomini: MappedCondominoRow[];
  unitEdits: UnitEditsMap;
  condominoEdits: CondominoEditsMap;
  onEditUnit: (index: number, field: UnitFieldKey, value: string) => void;
  onEditCondomino: (index: number, field: CondominoFieldKey, value: string) => void;
}): ReactElement {
  return (
    <div className="space-y-4">
      {units.length > 0 && <MillesimiTotalWarning units={units} />}
      {condomini.length > 0 && <UnassignedCondominiWarning condomini={condomini} units={units} />}
      {units.length > 0 && <UnitsPreview rows={units} edits={unitEdits} onEdit={onEditUnit} />}
      {condomini.length > 0 && <CondominiPreview rows={condomini} edits={condominoEdits} onEdit={onEditCondomino} />}
      {units.length === 0 && condomini.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Nessuna riga rilevata in nessuno dei fogli.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function PreviewSummary({ rows }: { rows: { errors: string[] }[] }): ReactElement {
  const validCount = rows.filter((r) => r.errors.length === 0).length;
  const errorCount = rows.length - validCount;
  return (
    <div className="flex items-center gap-4 text-sm">
      <span className="flex items-center gap-2 text-emerald-600">
        <CheckCircle2 className="h-4 w-4" /> {validCount} righe valide
      </span>
      {errorCount > 0 && (
        <span className="flex items-center gap-2 text-red-500">
          <AlertCircle className="h-4 w-4" /> {errorCount} righe con errori
        </span>
      )}
    </div>
  );
}

function EditableHint({ rows }: { rows: { errors: string[] }[] }): ReactElement | null {
  const hasErrors = rows.some((r) => r.errors.length > 0);
  if (!hasErrors) {
    return null;
  }
  return (
    <p className="text-xs text-muted-foreground">
      Correggi le celle evidenziate direttamente qui sotto: i valori vengono ri-controllati al volo.
    </p>
  );
}

function UnitsPreview({
  rows,
  edits,
  onEdit,
}: {
  rows: MappedUnitRow[];
  edits: UnitEditsMap;
  onEdit: (index: number, field: UnitFieldKey, value: string) => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>3a. Anteprima Unità</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <PreviewSummary rows={rows} />
        <EditableHint rows={rows} />
        <div className="max-h-[420px] overflow-auto">
          <DataList
            data={rows}
            columns={unitColumns(edits, onEdit)}
            renderMobile={(r) => <UnitMobileCard row={r} edits={edits} onEdit={onEdit} />}
            rowKey={(r) => String(r.index)}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function CondominiPreview({
  rows,
  edits,
  onEdit,
}: {
  rows: MappedCondominoRow[];
  edits: CondominoEditsMap;
  onEdit: (index: number, field: CondominoFieldKey, value: string) => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>3b. Anteprima Condomini</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <PreviewSummary rows={rows} />
        <EditableHint rows={rows} />
        <div className="max-h-[420px] overflow-auto">
          <DataList
            data={rows}
            columns={condominoColumns(edits, onEdit)}
            renderMobile={(r) => <CondominoMobileCard row={r} edits={edits} onEdit={onEdit} />}
            rowKey={(r) => String(r.index)}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function StatusCell({ errors }: { errors: string[] }): ReactElement {
  return errors.length > 0 ? (
    <span className="text-xs text-red-500">{errors.join(', ')}</span>
  ) : (
    <Badge variant="secondary">ok</Badge>
  );
}

function unitColumns(
  edits: UnitEditsMap,
  onEdit: (index: number, field: UnitFieldKey, value: string) => void,
): DataListColumn<MappedUnitRow>[] {
  const val = (r: MappedUnitRow, field: UnitFieldKey, fallback: string): string => edits[r.index]?.[field] ?? fallback;
  return [
    { header: '#', cell: (r) => <span className="text-xs text-muted-foreground">{r.index + 1}</span> },
    {
      header: 'Numero',
      cell: (r) => (
        <EditCell
          value={val(r, 'number', r.item.number)}
          onChange={(v) => {
            onEdit(r.index, 'number', v);
          }}
          invalid={!r.item.number}
        />
      ),
    },
    {
      header: 'Piano',
      cell: (r) => (
        <EditCell
          value={val(r, 'floor', numToStr(r.item.floor))}
          onChange={(v) => {
            onEdit(r.index, 'floor', v);
          }}
          inputMode="numeric"
        />
      ),
    },
    {
      header: 'Tipo',
      cell: (r) => (
        <EditSelect
          value={r.item.type}
          onChange={(v) => {
            onEdit(r.index, 'type', v);
          }}
          options={UNIT_TYPE_OPTIONS}
        />
      ),
    },
    {
      header: 'mq',
      cell: (r) => (
        <EditCell
          value={val(r, 'sqm', numToStr(r.item.sqm))}
          onChange={(v) => {
            onEdit(r.index, 'sqm', v);
          }}
          inputMode="numeric"
        />
      ),
    },
    {
      header: 'Mille',
      cell: (r) => (
        <EditCell
          value={val(r, 'millesimi', numToStr(r.item.millesimi))}
          onChange={(v) => {
            onEdit(r.index, 'millesimi', v);
          }}
          inputMode="numeric"
          invalid={!Number.isFinite(r.item.millesimi)}
        />
      ),
    },
    { header: 'Stato', cell: (r) => <StatusCell errors={r.errors} /> },
  ];
}

function condominoColumns(
  edits: CondominoEditsMap,
  onEdit: (index: number, field: CondominoFieldKey, value: string) => void,
): DataListColumn<MappedCondominoRow>[] {
  const val = (r: MappedCondominoRow, field: CondominoFieldKey, fallback: string): string =>
    edits[r.index]?.[field] ?? fallback;
  return [
    { header: '#', cell: (r) => <span className="text-xs text-muted-foreground">{r.index + 1}</span> },
    {
      header: 'Nome',
      cell: (r) => (
        <EditCell
          value={val(r, 'firstName', r.item.firstName)}
          onChange={(v) => {
            onEdit(r.index, 'firstName', v);
          }}
          invalid={!r.item.firstName}
        />
      ),
    },
    {
      header: 'Cognome',
      cell: (r) => (
        <EditCell
          value={val(r, 'lastName', r.item.lastName)}
          onChange={(v) => {
            onEdit(r.index, 'lastName', v);
          }}
          invalid={!r.item.lastName}
        />
      ),
    },
    {
      header: 'Email',
      cell: (r) => (
        <EditCell
          value={val(r, 'email', r.item.email)}
          onChange={(v) => {
            onEdit(r.index, 'email', v);
          }}
          inputMode="email"
          invalid={!r.item.email}
        />
      ),
    },
    {
      header: 'Telefono',
      cell: (r) => (
        <EditCell
          value={val(r, 'phone', r.item.phone ?? '')}
          onChange={(v) => {
            onEdit(r.index, 'phone', v);
          }}
          inputMode="tel"
        />
      ),
    },
    {
      header: 'CF',
      cell: (r) => (
        <EditCell
          value={val(r, 'codiceFiscale', r.item.codiceFiscale ?? '')}
          onChange={(v) => {
            onEdit(r.index, 'codiceFiscale', v);
          }}
        />
      ),
    },
    {
      header: 'Unità',
      cell: (r) => (
        <EditCell
          value={val(r, 'unitNumber', r.item.unitNumber ?? '')}
          onChange={(v) => {
            onEdit(r.index, 'unitNumber', v);
          }}
        />
      ),
    },
    {
      header: 'Titolo',
      cell: (r) => (
        <EditSelect
          value={r.item.titolo ?? ''}
          onChange={(v) => {
            onEdit(r.index, 'titolo', v);
          }}
          options={TITOLO_OPTIONS}
          placeholder="—"
        />
      ),
    },
    {
      header: 'Prop. princ.',
      cell: (r) => (
        <EditSelect
          value={r.item.mainOwner ? 'si' : 'no'}
          onChange={(v) => {
            onEdit(r.index, 'mainOwner', v);
          }}
          options={BOOL_FLAG_OPTIONS}
        />
      ),
    },
    {
      header: 'Aff. princ.',
      cell: (r) => (
        <EditSelect
          value={r.item.mainTenant ? 'si' : 'no'}
          onChange={(v) => {
            onEdit(r.index, 'mainTenant', v);
          }}
          options={BOOL_FLAG_OPTIONS}
        />
      ),
    },
    { header: 'Stato', cell: (r) => <StatusCell errors={r.errors} /> },
  ];
}

function MobileField({ label, children }: { label: string; children: ReactElement }): ReactElement {
  return (
    <div className="space-y-1">
      <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
      {children}
    </div>
  );
}

function MobileHeader({ index, errors }: { index: number; errors: string[] }): ReactElement {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs font-medium text-muted-foreground">#{index + 1}</span>
      {errors.length > 0 ? (
        <span className="text-xs text-red-500 shrink-0">{errors.length} err</span>
      ) : (
        <Badge variant="secondary">ok</Badge>
      )}
    </div>
  );
}

function UnitMobileCard({
  row,
  edits,
  onEdit,
}: {
  row: MappedUnitRow;
  edits: UnitEditsMap;
  onEdit: (index: number, field: UnitFieldKey, value: string) => void;
}): ReactElement {
  const hasError = row.errors.length > 0;
  const val = (field: UnitFieldKey, fallback: string): string => edits[row.index]?.[field] ?? fallback;
  const set =
    (field: UnitFieldKey) =>
    (v: string): void => {
      onEdit(row.index, field, v);
    };
  return (
    <div className={`space-y-2 ${hasError ? 'border border-red-200 rounded p-2 -m-2' : ''}`}>
      <MobileHeader index={row.index} errors={row.errors} />
      <div className="grid grid-cols-2 gap-2">
        <MobileField label="Numero">
          <EditCell value={val('number', row.item.number)} onChange={set('number')} invalid={!row.item.number} />
        </MobileField>
        <MobileField label="Piano">
          <EditCell value={val('floor', numToStr(row.item.floor))} onChange={set('floor')} inputMode="numeric" />
        </MobileField>
        <MobileField label="Tipo">
          <EditSelect value={row.item.type} onChange={set('type')} options={UNIT_TYPE_OPTIONS} />
        </MobileField>
        <MobileField label="Superficie (mq)">
          <EditCell value={val('sqm', numToStr(row.item.sqm))} onChange={set('sqm')} inputMode="numeric" />
        </MobileField>
        <MobileField label="Millesimi">
          <EditCell
            value={val('millesimi', numToStr(row.item.millesimi))}
            onChange={set('millesimi')}
            inputMode="numeric"
            invalid={!Number.isFinite(row.item.millesimi)}
          />
        </MobileField>
      </div>
      {hasError && <p className="text-xs text-red-500">{row.errors.join(', ')}</p>}
    </div>
  );
}

function CondominoMobileCard({
  row,
  edits,
  onEdit,
}: {
  row: MappedCondominoRow;
  edits: CondominoEditsMap;
  onEdit: (index: number, field: CondominoFieldKey, value: string) => void;
}): ReactElement {
  const hasError = row.errors.length > 0;
  const val = (field: CondominoFieldKey, fallback: string): string => edits[row.index]?.[field] ?? fallback;
  const set =
    (field: CondominoFieldKey) =>
    (v: string): void => {
      onEdit(row.index, field, v);
    };
  return (
    <div className={`space-y-2 ${hasError ? 'border border-red-200 rounded p-2 -m-2' : ''}`}>
      <MobileHeader index={row.index} errors={row.errors} />
      <div className="grid grid-cols-2 gap-2">
        <MobileField label="Nome">
          <EditCell
            value={val('firstName', row.item.firstName)}
            onChange={set('firstName')}
            invalid={!row.item.firstName}
          />
        </MobileField>
        <MobileField label="Cognome">
          <EditCell
            value={val('lastName', row.item.lastName)}
            onChange={set('lastName')}
            invalid={!row.item.lastName}
          />
        </MobileField>
        <div className="col-span-2">
          <MobileField label="Email">
            <EditCell
              value={val('email', row.item.email)}
              onChange={set('email')}
              inputMode="email"
              invalid={!row.item.email}
            />
          </MobileField>
        </div>
        <MobileField label="Telefono">
          <EditCell value={val('phone', row.item.phone ?? '')} onChange={set('phone')} inputMode="tel" />
        </MobileField>
        <MobileField label="Codice fiscale">
          <EditCell value={val('codiceFiscale', row.item.codiceFiscale ?? '')} onChange={set('codiceFiscale')} />
        </MobileField>
        <MobileField label="Unità">
          <EditCell value={val('unitNumber', row.item.unitNumber ?? '')} onChange={set('unitNumber')} />
        </MobileField>
        <MobileField label="Titolo">
          <EditSelect value={row.item.titolo ?? ''} onChange={set('titolo')} options={TITOLO_OPTIONS} placeholder="—" />
        </MobileField>
        <MobileField label="Proprietario principale">
          <EditSelect
            value={row.item.mainOwner ? 'si' : 'no'}
            onChange={set('mainOwner')}
            options={BOOL_FLAG_OPTIONS}
          />
        </MobileField>
        <MobileField label="Affittuario principale">
          <EditSelect
            value={row.item.mainTenant ? 'si' : 'no'}
            onChange={set('mainTenant')}
            options={BOOL_FLAG_OPTIONS}
          />
        </MobileField>
      </div>
      {hasError && <p className="text-xs text-red-500">{row.errors.join(', ')}</p>}
    </div>
  );
}

// ===================================================================
// Step 4 — Result
// ===================================================================

function scopeLabel(scope: 'unit' | 'condomino' | 'global'): string {
  if (scope === 'unit') {
    return 'Unità';
  }
  if (scope === 'condomino') {
    return 'Condomino';
  }
  return 'Globale';
}

export function Step4Result({
  result,
  onReset,
}: {
  result: BulkCreateBuildingImportResponseDto;
  onReset: () => void;
}): ReactElement {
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
              Import completato: {result.unitsCreated} unità create, {result.condominiCreated} condomini creati
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
              <AlertCircle className="h-5 w-5 text-red-500" />
              <p className="text-sm font-medium text-red-700">
                Import annullato: {result.errors.length} errori riscontrati
              </p>
            </div>
            <ul className="text-sm space-y-1">
              {result.errors.map((e, i) => (
                <li key={`${String(i)}-${e.identifier ?? ''}`} className="text-muted-foreground">
                  {scopeLabel(e.scope)} riga {e.rowIndex + 1}
                  {e.identifier ? ` (${e.identifier})` : ''}: {e.message}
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

// re-export types used by parts
export type { ParsedSheet };
