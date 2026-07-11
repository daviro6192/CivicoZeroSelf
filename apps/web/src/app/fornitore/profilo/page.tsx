'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import type { SupplierResponseDto } from '@civicozero/shared/dto/suppliers';

function CompanyInfoCard({ supplier }: { supplier: SupplierResponseDto | null }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Dati Aziendali</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">Ragione Sociale</label>
            <p className="text-sm text-gray-800 bg-gray-50 rounded-2xl px-4 py-2.5">{supplier?.company}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">Categoria</label>
            <p className="text-sm text-gray-800 bg-gray-50 rounded-2xl px-4 py-2.5">{supplier?.category}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">P.IVA</label>
            <p className="text-sm text-gray-800 font-mono bg-gray-50 rounded-2xl px-4 py-2.5">{supplier?.piva}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-600 mb-1.5">IBAN</label>
            <p className="text-sm text-gray-800 font-mono bg-gray-50 rounded-2xl px-4 py-2.5 break-all">
              {supplier?.iban}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface ContactData {
  contact: string;
  email: string;
  phone: string;
  address: string;
}

interface FieldsProps {
  form: ContactData;
  handleChange: (field: keyof ContactData) => (e: React.ChangeEvent<HTMLInputElement>) => void;
}

function ContactFormFields({ form, handleChange }: FieldsProps): ReactElement {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1.5">Referente</label>
        <Input
          value={form.contact}
          onChange={handleChange('contact')}
          required
          minLength={2}
          maxLength={100}
          placeholder="Nome e cognome"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1.5">Email</label>
        <Input
          type="email"
          value={form.email}
          onChange={handleChange('email')}
          required
          pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
          placeholder="info@azienda.it"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-600 mb-1.5">Telefono</label>
        <Input
          type="tel"
          value={form.phone}
          onChange={handleChange('phone')}
          required
          pattern="[+0-9\s\-()]{7,}"
          placeholder="+39 02 1234567"
        />
      </div>
      <div className="md:col-span-2">
        <label className="block text-sm font-medium text-gray-600 mb-1.5">Indirizzo</label>
        <Input value={form.address} onChange={handleChange('address')} placeholder="Via, numero civico, CAP, Città" />
      </div>
    </div>
  );
}

function ContactForm({ initial, onSave }: { initial: ContactData; onSave: (data: ContactData) => void }): ReactElement {
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  const handleChange =
    (field: keyof ContactData) =>
    (e: React.ChangeEvent<HTMLInputElement>): void => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const handleSubmit = async (e: React.SyntheticEvent): Promise<void> => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/suppliers/me', { method: 'PATCH', body: JSON.stringify(form) });
      toast.success('Profilo aggiornato');
      onSave(form);
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Informazioni di Contatto</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          onSubmit={(e): void => {
            void handleSubmit(e);
          }}
          className="space-y-6"
        >
          <ContactFormFields form={form} handleChange={handleChange} />
          <div className="pt-2">
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Salva Modifiche
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export default function SupplierProfilePage(): ReactElement {
  const [supplier, setSupplier] = useState<SupplierResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await api<SupplierResponseDto>('/suppliers/me');
      setSupplier(data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div>
        <PageHeader title="Profilo Aziendale" description="Gestisci le informazioni della tua azienda" />
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Profilo Aziendale" description="Gestisci le informazioni della tua azienda" />
      <div className="space-y-6 max-w-3xl">
        <CompanyInfoCard supplier={supplier} />
        <ContactForm
          initial={{
            contact: supplier?.contact ?? '',
            email: supplier?.email ?? '',
            phone: supplier?.phone ?? '',
            address: supplier?.address ?? '',
          }}
          onSave={() => {
            void load();
          }}
        />
      </div>
    </div>
  );
}
