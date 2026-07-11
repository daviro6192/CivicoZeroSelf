'use client';

import { type ReactElement, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { ContactForm, type ContactFormState } from './_components';

const INITIAL_FORM: ContactFormState = {
  name: '',
  email: '',
  phone: '',
  type: 'demo',
  message: '',
};

const TYPE_LABELS: Record<string, string> = {
  demo: 'Richiedi Demo',
  supporto: 'Supporto',
  altro: 'Altro',
};

function buildMessage(form: ContactFormState): string {
  const lines = [`Tipo richiesta: ${TYPE_LABELS[form.type] ?? form.type}`];
  if (form.phone.trim()) {
    lines.push(`Telefono: ${form.phone.trim()}`);
  }
  lines.push('', form.message.trim());
  return lines.join('\n');
}

export function ContattaciFormSection(): ReactElement {
  const [form, setForm] = useState(INITIAL_FORM);
  const [turnstileToken, setTurnstileToken] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setField = <K extends keyof ContactFormState>(field: K, value: ContactFormState[K]): void => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const canSubmit =
    form.name.trim().length >= 2 &&
    form.email.trim().length > 0 &&
    form.message.trim().length >= 10 &&
    turnstileToken.length > 0;

  const handleSubmit = async (e: React.SyntheticEvent): Promise<void> => {
    e.preventDefault();
    if (!canSubmit) {
      return;
    }
    setIsSubmitting(true);
    try {
      await api('/contact', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          message: buildMessage(form),
          turnstileToken,
        }),
      });
      toast.success('Messaggio inviato, ti risponderemo al più presto');
      setForm(INITIAL_FORM);
      setTurnstileToken('');
    } catch {
      // listener globale gestisce
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ContactForm
      form={form}
      setField={setField}
      turnstileToken={turnstileToken}
      onTurnstileSuccess={setTurnstileToken}
      isSubmitting={isSubmitting}
      canSubmit={canSubmit}
      onSubmit={(e) => {
        void handleSubmit(e);
      }}
    />
  );
}
