'use client';

import { type ReactElement, useEffect, useState } from 'react';
import Link from 'next/link';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { api } from '@/lib/api-client';

import { AttachmentsPicker } from '@/components/assemblies/attachments-picker';
import { AgendaEditor } from './_agenda-editor';
import { EditableFields } from './_editable-fields';
import { ParticipantsEditor } from './_participants-editor';

interface AssemblyConstraints {
  minNoticeDays: number;
  minDate: string;
}
interface Participant {
  condominoId: string;
  condominoName: string;
  millesimi: number;
}

interface AssemblyData {
  id: string;
  title: string;
  buildingId: string;
  buildingName: string;
  date: string;
  time: string;
  endTime?: string;
  location: string;
  type: string;
  totalMillesimi: number;
  firstCall?: string;
  secondCall?: string;
  participants?: Participant[];
  agendaItems?: { id: string; title: string; description?: string; order: number }[];
}

function useConstraints(): AssemblyConstraints | null {
  const [constraints, setConstraints] = useState<AssemblyConstraints | null>(null);
  useEffect(() => {
    const load = async (): Promise<void> => {
      try {
        setConstraints(await api<AssemblyConstraints>('/assemblies/constraints'));
      } catch {}
    };
    void load();
  }, []);
  return constraints;
}

export function BozzaSection({
  assembly,
  onAction,
  onReload,
}: {
  assembly: AssemblyData;
  onAction?: (action: string) => void;
  onReload?: () => void;
}): ReactElement {
  const participants = assembly.participants ?? [];
  const typeLabel = assembly.type === 'straordinaria' ? 'Straordinaria' : 'Ordinaria';
  const [confirmOpen, setConfirmOpen] = useState(false);
  const constraints = useConstraints();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Badge variant="secondary">{typeLabel}</Badge>
        <span className="text-sm text-muted-foreground">{assembly.buildingName}</span>
        <span className="text-sm text-muted-foreground">{participants.length} partecipanti</span>
        <span className="text-sm text-muted-foreground font-mono">{assembly.totalMillesimi} mill.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <EditableFields
            assembly={assembly}
            constraints={constraints}
            onSaved={() => {
              onReload?.();
            }}
          />
          <AgendaEditor assemblyId={assembly.id} items={assembly.agendaItems} onReload={onReload} />
          <AttachmentsPicker assemblyId={assembly.id} buildingId={assembly.buildingId} defaultKind="pre" />
        </div>
        <ParticipantsEditor
          assemblyId={assembly.id}
          buildingId={assembly.buildingId}
          participants={participants}
          canEdit
          onReload={onReload}
        />
      </div>

      <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 sm:gap-3">
        <Link href={`/studio/assemblee/${assembly.id}/convocazione`} className="w-full sm:w-auto">
          <Button variant="outline" className="w-full sm:w-auto">
            Convocazione
          </Button>
        </Link>
        <Button
          className="w-full sm:w-auto"
          onClick={() => {
            setConfirmOpen(true);
          }}
        >
          <Send className="h-4 w-4 mr-2" />
          Convoca Assemblea
        </Button>
      </div>

      <ConvokeDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        participantsCount={participants.length}
        onConfirm={() => {
          onAction?.('convoke');
        }}
      />
    </div>
  );
}

function ConvokeDialog({
  open,
  onOpenChange,
  participantsCount,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  participantsCount: number;
  onConfirm: () => void;
}): ReactElement {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Convocare l&apos;assemblea?</AlertDialogTitle>
          <AlertDialogDescription>
            Verranno inviate {participantsCount} email di convocazione ai partecipanti. Una volta convocata, non
            sarà&apos; più&apos; possibile modificare data, ora o partecipanti.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annulla</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Convoca e invia</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
