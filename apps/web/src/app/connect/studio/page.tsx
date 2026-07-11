'use client';

import { type ReactElement, useState, useEffect } from 'react';
import { Building2, Phone, Mail, MapPin, FileText, Globe, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { PageHeader } from '@/components/shared/page-header';
import { EmptyState } from '@/components/shared/empty-state';
import { api } from '@/lib/api-client';
import type { StudioResponseDto } from '@civicozero/shared';

interface ContactRowProps {
  icon: typeof Phone;
  label: string;
  value: string | undefined | null;
  href?: string;
}

function ContactRow({ icon: Icon, label, value, href }: ContactRowProps): ReactElement | null {
  if (!value) {
    return null;
  }
  const content = (
    <div className="flex items-start gap-3 py-3">
      <div className="h-9 w-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</p>
        <p className="text-sm font-medium break-words">{value}</p>
      </div>
    </div>
  );
  if (href) {
    return (
      <a href={href} className="block hover:bg-muted/50 -mx-3 px-3 rounded-lg transition-colors">
        {content}
      </a>
    );
  }
  return content;
}

export default function ConnectStudioPage(): ReactElement {
  const [studio, setStudio] = useState<StudioResponseDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void api<StudioResponseDto>('/studio')
      .then(setStudio)
      .catch(() => {
        setStudio(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!studio) {
    return (
      <div className="space-y-6">
        <PageHeader title="Il Mio Amministratore" description="Anagrafica dello studio collegato" />
        <EmptyState icon={Building2} title="Nessuno studio collegato" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Il Mio Amministratore" description="Anagrafica dello studio collegato" />
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Building2 className="h-7 w-7 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold leading-tight break-words">{studio.name}</h2>
              {studio.city && <p className="text-sm text-muted-foreground mt-0.5">{studio.city}</p>}
            </div>
          </div>
          <div className="divide-y">
            <ContactRow icon={MapPin} label="Indirizzo" value={studio.address} />
            <ContactRow
              icon={Phone}
              label="Telefono"
              value={studio.phone}
              href={studio.phone ? `tel:${studio.phone}` : undefined}
            />
            <ContactRow
              icon={Mail}
              label="Email"
              value={studio.email}
              href={studio.email ? `mailto:${studio.email}` : undefined}
            />
            <ContactRow
              icon={Mail}
              label="PEC"
              value={studio.pec}
              href={studio.pec ? `mailto:${studio.pec}` : undefined}
            />
            <ContactRow icon={FileText} label="Partita IVA" value={studio.piva} />
            <ContactRow icon={FileText} label="Codice Fiscale" value={studio.codiceFiscale} />
            <ContactRow icon={Globe} label="Sito web" value={studio.website} href={studio.website ?? undefined} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
