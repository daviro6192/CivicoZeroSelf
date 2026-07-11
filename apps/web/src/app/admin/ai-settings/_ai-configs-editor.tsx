'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Loader2, RotateCcw, Save, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api-client';
import type {
  AdminAiConfigDto,
  UpdateAdminAiConfigDto,
  TestAdminAiConfigDto,
  TestAdminAiConfigResponseDto,
} from '@civicozero/shared/dto/admin';

const OPERATION_LABELS: Record<string, string> = {
  document_analysis: 'Analisi documento',
  bank_parsing: 'Parsing estratto conto',
  balance_summary: 'Sintesi consuntivo',
  preventivo_summary: 'Sintesi preventivo',
  bulk_import: 'Mapping import massivo',
  balance_import: 'Import bilancio AI',
};

function opLabel(op: string): string {
  return OPERATION_LABELS[op] ?? op;
}

export interface EditState {
  systemPrompt: string;
  userPromptInstruction: string;
  model: string;
}

function useEditForm(cfg: AdminAiConfigDto): {
  form: EditState;
  setForm: (f: EditState) => void;
} {
  const [form, setForm] = useState({
    systemPrompt: cfg.systemPrompt,
    userPromptInstruction: cfg.userPromptInstruction,
    model: cfg.model,
  });
  useEffect(() => {
    setForm({
      systemPrompt: cfg.systemPrompt,
      userPromptInstruction: cfg.userPromptInstruction,
      model: cfg.model,
    });
  }, [cfg]);
  return { form, setForm };
}

function EditFormFields({ form, onChange }: { form: EditState; onChange: (f: EditState) => void }): ReactElement {
  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs font-medium block mb-1">Modello (vuoto = default env)</label>
        <Input
          value={form.model}
          onChange={(e): void => {
            onChange({ ...form, model: e.target.value });
          }}
          placeholder="anthropic/claude-haiku-4.5"
          className="font-mono text-xs"
        />
      </div>
      <div>
        <label className="text-xs font-medium block mb-1">System prompt</label>
        <Textarea
          value={form.systemPrompt}
          onChange={(e): void => {
            onChange({ ...form, systemPrompt: e.target.value });
          }}
          rows={6}
          className="font-mono text-xs"
        />
      </div>
      <div>
        <label className="text-xs font-medium block mb-1">User prompt (istruzione finale)</label>
        <Textarea
          value={form.userPromptInstruction}
          onChange={(e): void => {
            onChange({ ...form, userPromptInstruction: e.target.value });
          }}
          rows={6}
          className="font-mono text-xs"
        />
      </div>
    </div>
  );
}

function TestPanel({ operationType, form }: { operationType: string; form: EditState }): ReactElement {
  const [sample, setSample] = useState('');
  const [result, setResult] = useState<TestAdminAiConfigResponseDto | null>(null);
  const [testing, setTesting] = useState(false);

  const run = async (): Promise<void> => {
    setTesting(true);
    setResult(null);
    try {
      const body: TestAdminAiConfigDto = {
        systemPrompt: form.systemPrompt,
        userPromptInstruction: form.userPromptInstruction,
        model: form.model || undefined,
        samplePayload: sample || undefined,
      };
      const res = await api<TestAdminAiConfigResponseDto>(`/admin/ai-configs/${operationType}/test`, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      setResult(res);
    } catch {
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="border-t pt-4 space-y-3">
      <p className="text-xs font-medium">Test sandbox</p>
      <Textarea
        value={sample}
        onChange={(e): void => {
          setSample(e.target.value);
        }}
        rows={3}
        placeholder="Payload di esempio (opzionale)"
        className="text-xs"
      />
      <Button
        variant="secondary"
        size="sm"
        className="w-full sm:w-auto"
        disabled={testing}
        onClick={(): void => {
          void run();
        }}
      >
        {testing ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1.5" />}
        Esegui test
      </Button>
      {result && (
        <div className="rounded-md border bg-muted/40 p-3 space-y-2">
          <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground font-mono">
            <span>modello: {result.modelUsed}</span>
            <span>
              token in/out: {result.tokensIn}/{result.tokensOut}
            </span>
            <span>costo: ${result.costUsd.toFixed(5)}</span>
          </div>
          <pre className="text-xs whitespace-pre-wrap break-words font-mono max-h-64 overflow-auto">
            {result.content}
          </pre>
        </div>
      )}
    </div>
  );
}

function ActionButtons({
  saving,
  resetting,
  onSave,
  onReset,
}: {
  saving: boolean;
  resetting: boolean;
  onSave: () => void;
  onReset: () => void;
}): ReactElement {
  return (
    <div className="sticky bottom-0 left-0 right-0 bg-background border-t pt-3 pb-2 flex flex-col sm:flex-row gap-2">
      <Button onClick={onSave} disabled={saving} className="w-full sm:w-auto">
        {saving ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />}
        Salva
      </Button>
      <Button variant="outline" onClick={onReset} disabled={resetting} className="w-full sm:w-auto">
        {resetting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <RotateCcw className="h-4 w-4 mr-1.5" />}
        Reset default
      </Button>
    </div>
  );
}

export function EditDrawer({
  cfg,
  onClose,
  onSaved,
}: {
  cfg: AdminAiConfigDto;
  onClose: () => void;
  onSaved: () => void;
}): ReactElement {
  const { form, setForm } = useEditForm(cfg);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      const body: UpdateAdminAiConfigDto = {
        systemPrompt: form.systemPrompt,
        userPromptInstruction: form.userPromptInstruction,
        model: form.model,
      };
      await api(`/admin/ai-configs/${cfg.operationType}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast.success('Configurazione salvata');
      onSaved();
      onClose();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  const doReset = async (): Promise<void> => {
    setResetting(true);
    try {
      await api(`/admin/ai-configs/${cfg.operationType}/reset`, { method: 'POST' });
      toast.success('Configurazione ripristinata al default');
      onSaved();
      onClose();
    } catch {
    } finally {
      setResetting(false);
    }
  };

  return (
    <Sheet open onOpenChange={onClose}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{opLabel(cfg.operationType)}</SheetTitle>
        </SheetHeader>
        <div className="mt-4 pb-24">
          <EditFormFields form={form} onChange={setForm} />
          <div className="mt-6">
            <TestPanel operationType={cfg.operationType} form={form} />
          </div>
        </div>
        <ActionButtons
          saving={saving}
          resetting={resetting}
          onSave={(): void => void save()}
          onReset={(): void => void doReset()}
        />
      </SheetContent>
    </Sheet>
  );
}
