'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Mail, Send, Loader2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { EditTemplateDialog, TestTemplateDialog, type EmailTemplate } from './_template-email-dialogs';

const systemEmails = [
  { id: 'lock-bilancio', name: 'Lock bilancio', desc: 'Notifica ai condomini al blocco di preventivo/consuntivo' },
  { id: 'conclusione-assemblea', name: 'Conclusione assemblea', desc: 'Notifica con esito delibere a fine assemblea' },
  { id: 'rate-generate', name: 'Rate generate', desc: 'Notifica ai condomini quando vengono generate nuove rate' },
  { id: 'nota-credito', name: 'Nota credito emessa', desc: 'Notifica al condomino destinatario della nota credito' },
  {
    id: 'cambio-email',
    name: 'Conferma cambio email',
    desc: 'Email transazionale con link di conferma cambio indirizzo',
  },
  { id: 'recupero-password', name: 'Recupero password', desc: 'Email transazionale con link reset password' },
  {
    id: 'accesso-nuovo-device',
    name: 'Accesso nuovo dispositivo',
    desc: 'Alert di sicurezza al login da nuovo device',
  },
];

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso));
}

function useTemplates(): { templates: EmailTemplate[]; loading: boolean; reload: () => Promise<void> } {
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      setTemplates(await api<EmailTemplate[]>('/studio/templates'));
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  return { templates, loading, reload };
}

function TemplateCard({
  template,
  onEdit,
  onTest,
}: {
  template: EmailTemplate;
  onEdit: (t: EmailTemplate) => void;
  onTest: (t: EmailTemplate) => void;
}): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
            <div className="h-10 w-10 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
              <Mail className="h-5 w-5 text-primary-500" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-800 break-words">{template.subject}</p>
              <p className="text-xs font-mono text-gray-500 break-words">{template.slug}</p>
              <p className="text-xs text-gray-400 mt-1 sm:hidden">Modificato il {formatDate(template.updatedAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:flex-nowrap shrink-0">
            <span className="hidden sm:inline text-xs text-gray-400">
              Modificato il {formatDate(template.updatedAt)}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onTest(template);
              }}
            >
              <Send className="h-3.5 w-3.5" />
              Test
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                onEdit(template);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              Modifica
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SystemEmailsSection(): ReactElement {
  return (
    <div className="pt-2">
      <h3 className="text-sm font-semibold text-gray-700 mb-1">Email di sistema</h3>
      <p className="text-xs text-gray-500 mb-3">
        Email transazionali inviate automaticamente. Non sono personalizzabili per garantire coerenza di brand e
        sicurezza.
      </p>
      <div className="space-y-2">
        {systemEmails.map((tpl) => (
          <Card key={tpl.id}>
            <CardContent className="py-4">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-gray-400 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-gray-700">{tpl.name}</p>
                  <p className="text-xs text-gray-500">{tpl.desc}</p>
                </div>
                <span className="text-xs text-gray-400 italic">Sola lettura</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function TemplateList({
  templates,
  loading,
  onEdit,
  onTest,
}: {
  templates: EmailTemplate[];
  loading: boolean;
  onEdit: (t: EmailTemplate) => void;
  onTest: (t: EmailTemplate) => void;
}): ReactElement {
  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {templates.map((tpl) => (
        <TemplateCard key={tpl.id} template={tpl} onEdit={onEdit} onTest={onTest} />
      ))}
    </div>
  );
}

export function TemplateEmailTab(): ReactElement {
  const { templates, loading, reload } = useTemplates();
  const [selected, setSelected] = useState<EmailTemplate | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [testOpen, setTestOpen] = useState(false);

  return (
    <div className="space-y-6">
      <TemplateList
        templates={templates}
        loading={loading}
        onEdit={(t) => {
          setSelected(t);
          setEditOpen(true);
        }}
        onTest={(t) => {
          setSelected(t);
          setTestOpen(true);
        }}
      />
      <SystemEmailsSection />
      <EditTemplateDialog
        template={selected}
        open={editOpen}
        onOpenChange={setEditOpen}
        onSaved={() => void reload()}
      />
      <TestTemplateDialog template={selected} open={testOpen} onOpenChange={setTestOpen} />
    </div>
  );
}
