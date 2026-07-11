'use client';

import { type ReactElement, type ReactNode } from 'react';
import { Send, MessageCircle, Loader2 } from 'lucide-react';
import { Turnstile } from '@marsidev/react-turnstile';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ComboSelect } from '@/components/ui/combo-select';
import { TextField } from '@/components/ui/text-field';
import { TextareaField } from '@/components/ui/textarea-field';
interface ContactInfoItem {
  icon: ReactNode;
  label: string;
  value: string;
  desc: string;
}

export interface ContactFormState {
  name: string;
  email: string;
  phone: string;
  type: string;
  message: string;
}

interface ContactFormProps {
  form: ContactFormState;
  setField: <K extends keyof ContactFormState>(field: K, value: ContactFormState[K]) => void;
  turnstileToken: string;
  onTurnstileSuccess: (token: string) => void;
  isSubmitting: boolean;
  canSubmit: boolean;
  onSubmit: (e: React.SyntheticEvent) => void;
}

export function ContactForm(props: ContactFormProps): ReactElement {
  const { form, setField, turnstileToken, onTurnstileSuccess, isSubmitting, canSubmit, onSubmit } = props;
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  return (
    <Card className="p-8">
      <FormHeader />
      <form noValidate onSubmit={onSubmit} className="space-y-5">
        <FormGridTop form={form} setField={setField} />
        <FormGridBottom form={form} setField={setField} />
        <MessageField form={form} setField={setField} />
        {siteKey && (
          <div className="flex justify-center">
            <Turnstile
              siteKey={siteKey}
              onSuccess={onTurnstileSuccess}
              onError={() => {
                toast.error('Verifica anti-bot fallita, riprova');
              }}
            />
          </div>
        )}
        <Button size="lg" className="w-full gap-2" type="submit" disabled={!canSubmit || isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          {isSubmitting ? 'Invio in corso...' : 'Invia messaggio'}
        </Button>
        {!siteKey && (
          <p className="text-xs text-center text-muted-foreground">
            Token anti-bot non configurato: il modulo non può essere inviato.
          </p>
        )}
        {/* keep turnstileToken referenced for accessibility tooling */}
        <input type="hidden" name="turnstileToken" value={turnstileToken} />
      </form>
    </Card>
  );
}

function FormHeader(): ReactElement {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
        <MessageCircle className="h-5 w-5 text-primary-foreground" />
      </div>
      <div>
        <h2 className="text-xl font-bold">Inviaci un messaggio</h2>
        <p className="text-sm text-muted-foreground">Compila tutti i campi obbligatori</p>
      </div>
    </div>
  );
}

interface FieldsProps {
  form: ContactFormState;
  setField: <K extends keyof ContactFormState>(field: K, value: ContactFormState[K]) => void;
}

function FormGridTop({ form, setField }: FieldsProps): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <TextField
        label="Nome e Cognome"
        id="contact-name"
        placeholder="Mario Rossi"
        required
        minLength={2}
        maxLength={100}
        value={form.name}
        onChange={(e) => {
          setField('name', e.target.value);
        }}
      />
      <TextField
        label="Email"
        id="contact-email"
        type="email"
        placeholder="mario@email.com"
        required
        value={form.email}
        onChange={(e) => {
          setField('email', e.target.value);
        }}
      />
    </div>
  );
}

function FormGridBottom({ form, setField }: FieldsProps): ReactElement {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <TextField
        label="Telefono"
        type="tel"
        id="contact-phone"
        value={form.phone}
        placeholder="+39 333 123 4567"
        onChange={(e) => {
          setField('phone', e.target.value);
        }}
      />
      <ComboSelect
        label="Tipo di richiesta"
        required
        value={form.type}
        onChange={(v) => {
          setField('type', v);
        }}
        options={[
          { value: 'demo', label: 'Richiedi Demo' },
          { value: 'supporto', label: 'Supporto' },
          { value: 'altro', label: 'Altro' },
        ]}
        placeholder="Seleziona"
      />
    </div>
  );
}

function MessageField({ form, setField }: FieldsProps): ReactElement {
  return (
    <div className="space-y-2">
      <TextareaField
        label="Messaggio"
        id="contact-message"
        value={form.message}
        placeholder="Descrivi la tua richiesta..."
        maxLength={2000}
        minLength={10}
        rows={5}
        onChange={(e) => {
          setField('message', e.target.value);
        }}
        required
      />
    </div>
  );
}

export function ContactInfoCards({ items }: { items: ContactInfoItem[] }): ReactElement {
  return (
    <>
      {items.map((info) => (
        <Card key={info.label} className="p-6 hover:shadow-md transition-shadow">
          <CardContent className="p-0">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                {info.icon}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-muted-foreground mb-1">{info.label}</p>
                <p className="font-semibold break-words">{info.value}</p>
                <p className="text-sm text-muted-foreground mt-1 break-words">{info.desc}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  );
}

export function SupportHoursCard(): ReactElement {
  return (
    <Card className="p-6 bg-muted/50">
      <CardContent className="p-0">
        <h3 className="font-semibold mb-2">Orari di supporto</h3>
        <div className="space-y-2 text-sm text-muted-foreground">
          <div className="flex justify-between">
            <span>Lunedi - Venerdi</span>
            <span className="font-medium">9:00 - 18:00</span>
          </div>
          <div className="flex justify-between">
            <span>Sabato</span>
            <span className="font-medium">9:00 - 13:00</span>
          </div>
          <div className="flex justify-between">
            <span>Domenica</span>
            <span className="font-medium text-muted-foreground/50">Chiuso</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
