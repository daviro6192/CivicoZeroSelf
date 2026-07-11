'use client';

import { type ReactElement, useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

export interface EmailTemplate {
  id: string;
  slug: string;
  subject: string;
  body: string;
  variables: string[];
  updatedAt: string;
}

function TemplateFields({
  subject,
  body,
  variables,
  onSubject,
  onBody,
}: {
  subject: string;
  body: string;
  variables: string[];
  onSubject: (v: string) => void;
  onBody: (v: string) => void;
}): ReactElement {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="tpl-subject">Oggetto</Label>
        <Input
          id="tpl-subject"
          value={subject}
          onChange={(e) => {
            onSubject(e.target.value);
          }}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tpl-body">Corpo (HTML)</Label>
        <Textarea
          id="tpl-body"
          value={body}
          onChange={(e) => {
            onBody(e.target.value);
          }}
          rows={12}
          className="font-mono text-xs"
        />
      </div>
      {variables.length > 0 && (
        <div className="space-y-1.5">
          <Label>Variabili disponibili</Label>
          <div className="flex flex-wrap gap-1.5">
            {variables.map((v) => (
              <Badge key={v} variant="secondary" className="font-mono text-xs">
                {v}
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function EditTemplateDialog({
  template,
  open,
  onOpenChange,
  onSaved,
}: {
  template: EmailTemplate | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}): ReactElement {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (template) {
      setSubject(template.subject);
      setBody(template.body);
    }
  }, [template]);

  const handleSave = async (): Promise<void> => {
    if (!template) {
      return;
    }
    setSaving(true);
    try {
      await api(`/studio/templates/${template.slug}`, { method: 'PATCH', body: JSON.stringify({ subject, body }) });
      toast.success('Template aggiornato');
      onOpenChange(false);
      onSaved();
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Modifica template</DialogTitle>
          <DialogDescription className="font-mono text-xs">{template?.slug}</DialogDescription>
        </DialogHeader>
        <TemplateFields
          subject={subject}
          body={body}
          variables={template?.variables ?? []}
          onSubject={setSubject}
          onBody={setBody}
        />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={saving}
          >
            Annulla
          </Button>
          <Button
            onClick={() => {
              void handleSave();
            }}
            disabled={saving || subject.trim().length < 2}
          >
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Salva
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TestTemplateDialog({
  template,
  open,
  onOpenChange,
}: {
  template: EmailTemplate | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}): ReactElement {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) {
      setEmail('');
    }
  }, [open]);

  const handleSend = async (): Promise<void> => {
    if (!template) {
      return;
    }
    setSending(true);
    try {
      await api(`/studio/templates/${template.slug}/test`, {
        method: 'POST',
        body: JSON.stringify({ recipientEmail: email }),
      });
      toast.success('Email di test inviata');
      onOpenChange(false);
    } catch {
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invia email di test</DialogTitle>
          <DialogDescription>Invia una copia di prova del template &quot;{template?.subject}&quot;.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="test-email">Email destinatario</Label>
          <Input
            id="test-email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
            }}
            placeholder="nome@esempio.it"
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
            disabled={sending}
          >
            Annulla
          </Button>
          <Button
            onClick={() => {
              void handleSend();
            }}
            disabled={sending || !email.includes('@')}
          >
            {sending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Invia test
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
