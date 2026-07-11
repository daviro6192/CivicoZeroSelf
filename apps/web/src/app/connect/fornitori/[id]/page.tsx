'use client';

import { type ReactElement, useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { Wrench, Phone, Mail, Tag, User } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/shared/page-header';
import { SupplierRatingsCard } from '@/components/shared/supplier-ratings-card';
import { api } from '@/lib/api-client';

import type { SupplierPublicDto } from '@civicozero/shared/dto/suppliers';

interface InfoRowProps {
  icon: typeof Phone;
  label: string;
  value?: string;
}

function InfoRow({ icon: Icon, label, value }: InfoRowProps): ReactElement | null {
  if (!value) {
    return null;
  }
  return (
    <div className="flex items-center gap-3 py-3 border-b last:border-0">
      <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium truncate">{value}</p>
      </div>
    </div>
  );
}

export default function SupplierDetailPage(): ReactElement {
  const { id } = useParams<{ id: string }>();
  const [supplier, setSupplier] = useState<SupplierPublicDto | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<SupplierPublicDto>(`/suppliers/${id}/condomino`);
      setSupplier(data);
    } catch {}
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!supplier) {
    return <div className="py-12 text-center text-muted-foreground">Caricamento...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={supplier.company}
        breadcrumbs={[{ label: 'Fornitori', href: '/connect/fornitori' }, { label: supplier.company }]}
      />

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <Wrench className="h-7 w-7 text-primary" />
            </div>
            <div>
              <h2 className="text-xl font-bold">{supplier.company}</h2>
              <Badge variant="secondary" className="mt-1">
                {supplier.category}
              </Badge>
            </div>
          </div>

          <InfoRow icon={User} label="Referente" value={supplier.contact} />
          <InfoRow icon={Phone} label="Telefono" value={supplier.phone} />
          <InfoRow icon={Mail} label="Email" value={supplier.email} />
          <InfoRow icon={Tag} label="Categoria" value={supplier.category} />
        </CardContent>
      </Card>

      <SupplierRatingsCard supplierId={supplier.id} />
    </div>
  );
}
