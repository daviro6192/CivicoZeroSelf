'use client';

import { type ReactElement } from 'react';
import { ArrowLeft, ArrowRight, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import type {
  BulkCreateBuildingImportDto,
  BulkCreateBuildingImportResponseDto,
  BuildingResponseDto,
} from '@civicozero/shared/dto/buildings';
import { BULK_CONDOMINI_MAX } from '@/lib/validators';
import {
  isCondominoMappingComplete,
  isUnitMappingComplete,
  type CondominoColumnMapping,
  type UnitColumnMapping,
  type CondominoFieldKey,
  type UnitFieldKey,
  type MappedCondominoRow,
  type MappedUnitRow,
  type ParsedFile,
  type CondominoEditsMap,
  type UnitEditsMap,
} from './_wizard-lib';
import { Step1Upload, Step2Mapping, Step3Preview, Step4Result } from './_components';

export type WizardStep = 1 | 2 | 3 | 4;

export interface WizardState {
  step: WizardStep;
  buildingId: string;
  parsedFile: ParsedFile | null;
  unitMapping: UnitColumnMapping;
  condominoMapping: CondominoColumnMapping;
  unitEdits: UnitEditsMap;
  condominoEdits: CondominoEditsMap;
  result: BulkCreateBuildingImportResponseDto | null;
  submitting: boolean;
}

export const INITIAL_STATE: WizardState = {
  step: 1,
  buildingId: '',
  parsedFile: null,
  unitMapping: {},
  condominoMapping: {},
  unitEdits: {},
  condominoEdits: {},
  result: null,
  submitting: false,
};

export function withMappingUpdate<K extends string>(
  prev: Partial<Record<K, string>>,
  field: K,
  col: string | undefined,
): Partial<Record<K, string>> {
  if (!col) {
    const entries = Object.entries(prev).filter(([k]) => k !== field);
    return Object.fromEntries(entries) as Partial<Record<K, string>>;
  }
  return { ...prev, [field]: col };
}

export interface MappedDataset {
  units: MappedUnitRow[];
  condomini: MappedCondominoRow[];
}

function step2Ready(state: WizardState): boolean {
  const hasUnits = state.parsedFile?.units !== null && state.parsedFile?.units !== undefined;
  const hasCondomini = state.parsedFile?.condomini !== null && state.parsedFile?.condomini !== undefined;
  const unitOk = !hasUnits || isUnitMappingComplete(state.unitMapping);
  const condOk = !hasCondomini || isCondominoMappingComplete(state.condominoMapping);
  return unitOk && condOk;
}

function step3Ready(mapped: MappedDataset): boolean {
  const total = mapped.units.length + mapped.condomini.length;
  if (total === 0 || total > BULK_CONDOMINI_MAX) {
    return false;
  }
  return mapped.units.every((r) => r.errors.length === 0) && mapped.condomini.every((r) => r.errors.length === 0);
}

export function computeCanAdvance(state: WizardState, mapped: MappedDataset): boolean {
  if (state.step === 1) {
    return state.buildingId !== '' && state.parsedFile !== null;
  }
  if (state.step === 2) {
    return step2Ready(state);
  }
  if (state.step === 3) {
    return step3Ready(mapped);
  }
  return false;
}

export async function submitBulkImport(
  buildingId: string,
  mapped: MappedDataset,
): Promise<BulkCreateBuildingImportResponseDto> {
  const payload: BulkCreateBuildingImportDto = {
    units: mapped.units.map((r) => r.item),
    condomini: mapped.condomini.map((r) => r.item),
    sendInvite: false,
  };
  return api<BulkCreateBuildingImportResponseDto>(`/buildings/${buildingId}/bulk-import`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

function NextOrSubmitButton({
  step,
  canAdvance,
  submitting,
  onNext,
  onSubmit,
}: {
  step: WizardStep;
  canAdvance: boolean;
  submitting: boolean;
  onNext: () => void;
  onSubmit: () => void;
}): ReactElement | null {
  if (step < 3) {
    return (
      <Button type="button" disabled={!canAdvance} onClick={onNext}>
        Avanti
        <ArrowRight className="h-4 w-4 ml-2" />
      </Button>
    );
  }
  if (step === 3) {
    return (
      <Button type="button" disabled={!canAdvance || submitting} onClick={onSubmit}>
        {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
        Importa
      </Button>
    );
  }
  return null;
}

export function WizardNav({
  step,
  canAdvance,
  submitting,
  onBack,
  onNext,
  onSubmit,
}: {
  step: WizardStep;
  canAdvance: boolean;
  submitting: boolean;
  onBack: () => void;
  onNext: () => void;
  onSubmit: () => void;
}): ReactElement {
  return (
    <div className="flex justify-between items-center">
      <Button type="button" variant="outline" disabled={step === 1} onClick={onBack}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Indietro
      </Button>
      <NextOrSubmitButton
        step={step}
        canAdvance={canAdvance}
        submitting={submitting}
        onNext={onNext}
        onSubmit={onSubmit}
      />
    </div>
  );
}

export interface WizardBodyProps {
  state: WizardState;
  buildings: BuildingResponseDto[];
  mapped: MappedDataset;
  onBuildingChange: (id: string) => void;
  onFileChange: (f: File | null) => void;
  onUnitMappingChange: (field: UnitFieldKey, col: string | undefined) => void;
  onCondominoMappingChange: (field: CondominoFieldKey, col: string | undefined) => void;
  onEditUnitCell: (index: number, field: UnitFieldKey, value: string) => void;
  onEditCondominoCell: (index: number, field: CondominoFieldKey, value: string) => void;
  onReset: () => void;
}

export function WizardBody(props: WizardBodyProps): ReactElement {
  const { state, buildings, mapped, onBuildingChange, onFileChange, onReset } = props;
  if (state.step === 1) {
    return (
      <Step1Upload
        buildings={buildings}
        buildingId={state.buildingId}
        onBuildingChange={onBuildingChange}
        onFileChange={onFileChange}
        parsedFile={state.parsedFile}
      />
    );
  }
  if (state.step === 2 && state.parsedFile) {
    return (
      <Step2Mapping
        parsedFile={state.parsedFile}
        unitMapping={state.unitMapping}
        condominoMapping={state.condominoMapping}
        onUnitMappingChange={props.onUnitMappingChange}
        onCondominoMappingChange={props.onCondominoMappingChange}
      />
    );
  }
  if (state.step === 3) {
    return (
      <Step3Preview
        units={mapped.units}
        condomini={mapped.condomini}
        unitEdits={state.unitEdits}
        condominoEdits={state.condominoEdits}
        onEditUnit={props.onEditUnitCell}
        onEditCondomino={props.onEditCondominoCell}
      />
    );
  }
  if (state.step === 4 && state.result) {
    return <Step4Result result={state.result} onReset={onReset} />;
  }
  return <div />;
}
