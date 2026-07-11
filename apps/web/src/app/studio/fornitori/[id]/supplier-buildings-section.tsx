'use client';

import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { Building2, Link2, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { LinkBuildingDialog } from './link-building-dialog';

export function SupplierBuildingsSection({
  supplierId,
  buildings,
  onChanged,
}: {
  supplierId: string;
  buildings: { id: string; name: string }[];
  onChanged: () => void;
}): ReactElement {
  const [linkOpen, setLinkOpen] = useState(false);

  const handleUnlink = async (buildingId: string): Promise<void> => {
    try {
      await api(`/suppliers/${supplierId}/buildings/${buildingId}`, { method: 'DELETE' });
      toast.success('Immobile scollegato');
      onChanged();
    } catch {}
  };

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Immobili collegati</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setLinkOpen(true);
          }}
        >
          <Link2 className="h-4 w-4 mr-2" />
          Collega immobile
        </Button>
      </div>
      {buildings.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nessun immobile collegato.</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {buildings.map((b) => (
            <Badge key={b.id} variant="outline" className="gap-1 pl-2.5 pr-1">
              <Link href={`/studio/immobili/${b.id}`} className="hover:underline">
                {b.name}
              </Link>
              <button
                type="button"
                aria-label={`Scollega ${b.name}`}
                className="ml-0.5 rounded-sm p-0.5 text-muted-foreground hover:text-destructive"
                onClick={() => {
                  void handleUnlink(b.id);
                }}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <LinkBuildingDialog
        supplierId={supplierId}
        linkedIds={buildings.map((b) => b.id)}
        open={linkOpen}
        onOpenChange={setLinkOpen}
        onLinked={onChanged}
      />
    </div>
  );
}
