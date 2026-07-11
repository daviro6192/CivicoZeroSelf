'use client';

import { type ReactElement, useState } from 'react';
import { Mail, Phone, MapPin, Send, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface ContactInfo {
  email: string;
  phone: string;
  address: string;
  addressDetail: string;
}

const requestTypes = [
  { value: 'demo', label: 'Richiedi Demo' },
  { value: 'supporto', label: 'Supporto' },
  { value: 'altro', label: 'Altro' },
];

export default function ContattaciForm({ contactInfo }: { contactInfo: ContactInfo }): ReactElement {
  const [form, setForm] = useState({
    nome: '',
    email: '',
    telefono: '',
    tipo: 'demo',
    messaggio: '',
  });

  const handleChange =
    (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>): void => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const handleSubmit = (e: React.SyntheticEvent): void => {
    e.preventDefault();
  };

  const infoCards = [
    { icon: Mail, label: 'Email', value: contactInfo.email, desc: 'Rispondiamo entro 24 ore lavorative' },
    { icon: Phone, label: 'Telefono', value: contactInfo.phone, desc: 'Lun - Ven, 9:00 - 18:00' },
    { icon: MapPin, label: 'Sede', value: contactInfo.address, desc: contactInfo.addressDetail },
  ];

  return (
    <div className="flex flex-col">
      <ContactHero />
      <ContactContent form={form} handleChange={handleChange} handleSubmit={handleSubmit} infoCards={infoCards} />
    </div>
  );
}

function ContactHero(): ReactElement {
  return (
    <section className="bg-gradient-to-b from-primary-50 to-white pt-32 pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <Badge variant="primary" className="mb-4">
          Contatti
        </Badge>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Contattaci</h1>
        <p className="text-lg text-gray-500">
          Hai domande o vuoi richiedere una demo? Compila il modulo e ti risponderemo al più presto.
        </p>
      </div>
    </section>
  );
}

interface InfoCard {
  icon: typeof Mail;
  label: string;
  value: string;
  desc: string;
}

interface ContactContentProps {
  form: { nome: string; email: string; telefono: string; tipo: string; messaggio: string };
  handleChange: (
    field: string,
  ) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  handleSubmit: (e: React.SyntheticEvent) => void;
  infoCards: InfoCard[];
}

function ContactContent({ form, handleChange, handleSubmit, infoCards }: ContactContentProps): ReactElement {
  return (
    <section className="py-16 flex-1">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
          <div className="lg:col-span-3">
            <ContactForm form={form} handleChange={handleChange} handleSubmit={handleSubmit} />
          </div>
          <div className="lg:col-span-2 space-y-5">
            <ContactInfoCards infoCards={infoCards} />
            <ContactHours />
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactForm({ form, handleChange, handleSubmit }: Omit<ContactContentProps, 'infoCards'>): ReactElement {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-lg p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-xl bg-primary-500 flex items-center justify-center">
          <MessageCircle className="h-5 w-5 text-white" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-gray-900">Inviaci un messaggio</h2>
          <p className="text-sm text-gray-500">Compila tutti i campi obbligatori</p>
        </div>
      </div>
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <ContactFormFields form={form} handleChange={handleChange} />
        <Button variant="default" size="lg" className="w-full gap-2" type="submit">
          <Send className="h-4 w-4" />
          Invia messaggio
        </Button>
      </form>
    </div>
  );
}

const INPUT_CLASS =
  'h-10 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm text-gray-800' +
  ' placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-400' +
  ' focus:ring-offset-1 focus:border-primary-400 transition-shadow duration-150';
const TEXTAREA_CLASS =
  'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800' +
  ' placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-400' +
  ' focus:ring-offset-1 focus:border-primary-400 transition-shadow duration-150 resize-none';

function FieldLabel({ children, required }: { children: string; required?: boolean }): ReactElement {
  return (
    <label className="text-sm font-medium text-gray-700">
      {children}
      {required && <span className="text-destructive-500 ml-0.5">*</span>}
    </label>
  );
}

function ContactFormFields({
  form,
  handleChange,
}: {
  form: ContactContentProps['form'];
  handleChange: ContactContentProps['handleChange'];
}): ReactElement {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-1.5">
          <FieldLabel required>Nome e Cognome</FieldLabel>
          <input
            placeholder="Mario Rossi"
            required
            value={form.nome}
            onChange={handleChange('nome')}
            className={INPUT_CLASS}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel required>Email</FieldLabel>
          <input
            type="email"
            placeholder="mario@email.com"
            required
            value={form.email}
            onChange={handleChange('email')}
            className={INPUT_CLASS}
          />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-1.5">
          <FieldLabel>Telefono</FieldLabel>
          <input
            type="tel"
            placeholder="+39 333 123 4567"
            value={form.telefono}
            onChange={handleChange('telefono')}
            className={INPUT_CLASS}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <FieldLabel required>Tipo di richiesta</FieldLabel>
          <select value={form.tipo} onChange={handleChange('tipo')} className={INPUT_CLASS}>
            {requestTypes.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <FieldLabel required>Messaggio</FieldLabel>
        <textarea
          rows={5}
          placeholder="Descrivi la tua richiesta..."
          required
          value={form.messaggio}
          onChange={handleChange('messaggio')}
          className={TEXTAREA_CLASS}
        />
      </div>
    </>
  );
}

function ContactInfoCards({ infoCards }: { infoCards: InfoCard[] }): ReactElement {
  return (
    <>
      {infoCards.map((info) => (
        <div
          key={info.label}
          className="bg-white rounded-2xl border border-gray-100 p-6 hover:border-gray-200 hover:shadow-lg transition-all duration-300"
        >
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-xl bg-primary-50 flex items-center justify-center flex-shrink-0">
              <info.icon className="h-6 w-6 text-primary-500" />
            </div>
            <div>
              <p className="text-sm text-gray-400 mb-1">{info.label}</p>
              <p className="text-base font-semibold text-gray-900">{info.value}</p>
              <p className="text-sm text-gray-500 mt-1">{info.desc}</p>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

function ContactHours(): ReactElement {
  return (
    <div className="bg-gray-50 rounded-2xl border border-gray-100 p-6">
      <h3 className="font-semibold text-gray-900 mb-2">Orari di supporto</h3>
      <div className="space-y-2 text-sm text-gray-600">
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
          <span className="font-medium text-gray-400">Chiuso</span>
        </div>
      </div>
    </div>
  );
}
