import { type ReactElement } from 'react';
import { UserX, UserCog, Star } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { UNIT_TYPE_LABELS, labelFor } from '@/lib/enum-labels';
import { TITOLI } from '@civicozero/shared/types/enums';

import { TextField } from '@/components/ui/text-field';
const UNIT_TYPES = [
  { value: 'appartamento', label: 'Appartamento' },
  { value: 'unita_indipendente', label: 'Unità indipendente' },
  { value: 'ufficio', label: 'Ufficio' },
  { value: 'negozio', label: 'Negozio' },
  { value: 'magazzino', label: 'Magazzino' },
  { value: 'box_auto', label: 'Box auto' },
  { value: 'cantina', label: 'Cantina' },
];

export interface UnitFormState {
  floor: string;
  number: string;
  type: string;
  sqm: string;
  millesimi: string;
  foglio: string;
  particella: string;
  subalterno: string;
  categoriaCatastale: string;
  renditaCatastale: string;
  occupantsCount: string;
}

interface UnitFormFieldsProps {
  form: UnitFormState;
  onChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  setForm: React.Dispatch<React.SetStateAction<UnitFormState>>;
}

export function UnitFormFields({ form, onChange, setForm }: UnitFormFieldsProps): ReactElement {
  return (
    <>
      <div>
        <h3 className="text-sm font-semibold mb-4">Dati Unità</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <TextField
            label="Piano"
            type="number"
            id="floor"
            value={form.floor}
            placeholder="Es. 3"
            min={-5}
            max={100}
            onChange={onChange('floor')}
            required
          />
          <TextField
            label="Interno"
            type="text"
            id="number"
            value={form.number}
            placeholder="Es. 12A"
            onChange={onChange('number')}
            required
          />
          <ComboSelect
            label="Tipo"
            value={form.type}
            onChange={(v) => {
              setForm((prev) => ({ ...prev, type: v }));
            }}
            options={UNIT_TYPES}
            placeholder="Seleziona tipo"
            required
          />
          <TextField
            label="Superficie (mq)"
            type="number"
            id="sqm"
            value={form.sqm}
            placeholder="Es. 85.5"
            min={1}
            step="0.01"
            onChange={onChange('sqm')}
            required
          />
          <TextField
            label="Millesimi"
            type="number"
            id="millesimi"
            value={form.millesimi}
            placeholder="Es. 45.5"
            min={0}
            max={1000}
            step="0.0001"
            onChange={onChange('millesimi')}
            required
          />
          <TextField
            label="Numero persone"
            type="number"
            id="occupantsCount"
            value={form.occupantsCount}
            placeholder="Es. 3"
            min={0}
            onChange={onChange('occupantsCount')}
          />
        </div>
      </div>
      <div>
        <h3 className="text-sm font-semibold mb-4">Dati Catastali</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <TextField
            label="Foglio"
            type="text"
            id="foglio"
            value={form.foglio}
            placeholder="Es. 125"
            onChange={onChange('foglio')}
          />
          <TextField
            label="Particella"
            type="text"
            id="particella"
            value={form.particella}
            placeholder="Es. 340"
            onChange={onChange('particella')}
          />
          <TextField
            label="Subalterno"
            type="text"
            id="subalterno"
            value={form.subalterno}
            placeholder="Es. 5"
            onChange={onChange('subalterno')}
          />
          <TextField
            label="Categoria"
            type="text"
            id="categoriaCatastale"
            value={form.categoriaCatastale}
            placeholder="Es. A/2"
            onChange={onChange('categoriaCatastale')}
          />
          <TextField
            label="Rendita Catastale"
            type="number"
            id="renditaCatastale"
            value={form.renditaCatastale}
            placeholder="Es. 750.00"
            step="0.01"
            onChange={onChange('renditaCatastale')}
          />
        </div>
      </div>
    </>
  );
}

const fmt = (a: number): string => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);

export interface UnitTitolare {
  id: string;
  condominoId: string;
  condominoName: string;
  titolo: string;
  isMain: boolean;
}

// titoli che possono essere principali del proprio gruppo (proprietari / affittuari)
const MAIN_ELIGIBLE_TITOLI = new Set(['proprietario', 'comproprietario', 'affittuario', 'comodatario']);

// priorita di titolo seguendo l'ordine dell'enum (proprieta prima, locazione dopo)
function titoloRank(titolo: string): number {
  const i = (TITOLI as readonly string[]).indexOf(titolo);
  return i === -1 ? TITOLI.length : i;
}

// ordine stabile dei titolari: per gruppo di titolo e poi alfabetico, indipendente da isMain
// cosi l'ordine non cambia quando si modifica il titolare principale
function sortTitolari(condomini: UnitTitolare[]): UnitTitolare[] {
  return [...condomini].sort((a, b) => {
    const rank = titoloRank(a.titolo) - titoloRank(b.titolo);
    if (rank !== 0) {
      return rank;
    }
    return a.condominoName.localeCompare(b.condominoName, 'it');
  });
}

// etichetta del badge principale in base al gruppo del titolo
function mainBadgeLabel(titolo: string): string {
  return titolo === 'affittuario' || titolo === 'comodatario' ? 'Affittuario principale' : 'Proprietario principale';
}

export interface UnitDetail {
  id: string;
  buildingId: string;
  floor: number;
  number: string;
  type: string;
  sqm: number;
  millesimi: number;
  condomini: UnitTitolare[];
  foglio?: string;
  particella?: string;
  subalterno?: string;
  categoriaCatastale?: string;
  renditaCatastale?: number;
  occupantsCount?: number;
  createdAt: string;
}

function InfoRow({
  label,
  value,
  mono,
  children,
}: {
  label: string;
  value?: string;
  mono?: boolean;
  children?: React.ReactNode;
}): ReactElement {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-sm text-muted-foreground shrink-0">{label}</span>
      {children ?? (
        <span className={`text-sm font-medium text-right break-words min-w-0 ${mono ? 'font-mono' : ''}`}>{value}</span>
      )}
    </div>
  );
}

const TITOLO_LABELS: Record<string, string> = {
  proprietario: 'Proprietario',
  comproprietario: 'Comproprietario',
  nudo_proprietario: 'Nudo proprietario',
  usufruttuario: 'Usufruttuario',
  affittuario: 'Affittuario',
  comodatario: 'Comodatario',
};

function formatTitolo(value: string): string {
  return TITOLO_LABELS[value] ?? value;
}

interface UnitInfoCardsProps {
  unit: UnitDetail;
  onAddCondomino?: () => void;
  onRemoveCondomino?: (condominoId: string) => void;
  onChangeTitolo?: (condominoId: string) => void;
  onSetMain?: (condominoId: string) => void;
}

export function UnitInfoCards({
  unit,
  onAddCondomino,
  onRemoveCondomino,
  onChangeTitolo,
  onSetMain,
}: UnitInfoCardsProps): ReactElement {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informazioni</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <InfoRow label="Piano" value={String(unit.floor)} />
            <InfoRow label="Interno" value={unit.number} mono />
            <InfoRow label="Tipo">
              <Badge variant="secondary">{labelFor(UNIT_TYPE_LABELS, unit.type)}</Badge>
            </InfoRow>
            <InfoRow label="Superficie" value={`${String(unit.sqm)} mq`} />
            <InfoRow label="Millesimi" value={String(unit.millesimi)} mono />
            <InfoRow
              label="Numero persone"
              value={unit.occupantsCount !== undefined ? String(unit.occupantsCount) : '-'}
              mono
            />
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dati Catastali</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <InfoRow label="Foglio" value={unit.foglio ?? '-'} mono />
            <InfoRow label="Particella" value={unit.particella ?? '-'} mono />
            <InfoRow label="Subalterno" value={unit.subalterno ?? '-'} mono />
            <InfoRow label="Categoria" value={unit.categoriaCatastale ?? '-'} />
            <InfoRow label="Rendita" value={unit.renditaCatastale ? fmt(unit.renditaCatastale) : '-'} mono />
          </div>
        </CardContent>
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Titolari</CardTitle>
          {onAddCondomino && (
            <Button variant="outline" size="sm" onClick={onAddCondomino}>
              Aggiungi titolare
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {unit.condomini.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nessun titolare assegnato.</p>
          ) : (
            <div className="space-y-2">
              {sortTitolari(unit.condomini).map((uc) => (
                <div key={uc.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium break-words">{uc.condominoName}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      <Badge variant="secondary">{formatTitolo(uc.titolo)}</Badge>
                      {uc.isMain && (
                        <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">
                          <Star className="h-3 w-3 mr-1" />
                          {mainBadgeLabel(uc.titolo)}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {onSetMain && !uc.isMain && MAIN_ELIGIBLE_TITOLI.has(uc.titolo) && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-1.5"
                        title="Rendi principale"
                        onClick={() => {
                          onSetMain(uc.condominoId);
                        }}
                      >
                        <Star className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {onChangeTitolo && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-1.5"
                        onClick={() => {
                          onChangeTitolo(uc.condominoId);
                        }}
                      >
                        <UserCog className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {onRemoveCondomino && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-1.5 text-destructive"
                        onClick={() => {
                          onRemoveCondomino(uc.condominoId);
                        }}
                      >
                        <UserX className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

interface UnitEditFormProps {
  form: UnitFormState;
  onChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  setForm: React.Dispatch<React.SetStateAction<UnitFormState>>;
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
}

export function UnitEditForm({ form, onChange, setForm, saving, onSave, onCancel }: UnitEditFormProps): ReactElement {
  return (
    <Card className="max-w-2xl mx-auto">
      <CardContent className="pt-6 space-y-6">
        <UnitFormFields form={form} onChange={onChange} setForm={setForm} />
        <div className="flex items-center gap-3 pt-4">
          <Button disabled={saving} onClick={onSave}>
            {saving ? 'Salvataggio...' : 'Salva'}
          </Button>
          <Button variant="outline" onClick={onCancel}>
            Annulla
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
