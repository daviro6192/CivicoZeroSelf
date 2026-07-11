'use client';

import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { FileText, Calculator, Users, Sparkles, ExternalLink } from 'lucide-react';
import type { DocumentResponseDto } from '@civicozero/shared';
import type { EntityExtractionType } from '@civicozero/shared/types/enums';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ExtractEntityDialog } from './_extract-entity-dialog';

interface Props {
  doc: DocumentResponseDto;
  onRefreshed: (d: DocumentResponseDto) => void;
}

const ENTITY_LABELS: Record<EntityExtractionType, string> = {
  invoice: 'Fattura',
  balance_sheet: 'Bilancio',
  assembly: 'Assemblea',
};

function suggestedTypeFor(doc: DocumentResponseDto): EntityExtractionType | null {
  const cat = (doc.aiCategory ?? doc.category).toLowerCase();
  if (cat.includes('fattura') || cat === 'altro') {
    return 'invoice';
  }
  if (cat.includes('bilancio')) {
    return 'balance_sheet';
  }
  if (cat.includes('convocazione') || cat.includes('verbale') || cat.includes('assemblea')) {
    return 'assembly';
  }
  return null;
}

export function ExtractEntityCard({ doc, onRefreshed }: Props): ReactElement {
  const [openType, setOpenType] = useState<EntityExtractionType | null>(null);
  const suggested = suggestedTypeFor(doc);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Sparkles className="h-5 w-5 text-primary" />
          Importa entita da AI
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground">
          Estrai automaticamente i dati strutturati dal documento e crea l&apos;entita collegata.
        </p>
        <div className="flex flex-col gap-2">
          <EntityRow
            doc={doc}
            entityType="invoice"
            label={ENTITY_LABELS.invoice}
            icon={<FileText className="h-4 w-4" />}
            linkedId={doc.invoiceSourceId ?? null}
            linkPath={(id) => `/studio/finanze?tab=fatture&buildingId=${doc.buildingId ?? ''}#${id}`}
            suggested={suggested === 'invoice'}
            onOpen={() => {
              setOpenType('invoice');
            }}
          />
          <EntityRow
            doc={doc}
            entityType="balance_sheet"
            label={ENTITY_LABELS.balance_sheet}
            icon={<Calculator className="h-4 w-4" />}
            linkedId={doc.balanceSheetSourceId ?? null}
            linkPath={(id) => `/studio/bilanci/${id}`}
            suggested={suggested === 'balance_sheet'}
            onOpen={() => {
              setOpenType('balance_sheet');
            }}
          />
          <EntityRow
            doc={doc}
            entityType="assembly"
            label={ENTITY_LABELS.assembly}
            icon={<Users className="h-4 w-4" />}
            linkedId={doc.assemblySourceId ?? null}
            linkPath={(id) => `/studio/assemblee/${id}`}
            suggested={suggested === 'assembly'}
            onOpen={() => {
              setOpenType('assembly');
            }}
          />
        </div>
      </CardContent>
      {openType && (
        <ExtractEntityDialog
          doc={doc}
          entityType={openType}
          onClose={() => {
            setOpenType(null);
          }}
          onCreated={(updated) => {
            setOpenType(null);
            onRefreshed(updated);
          }}
        />
      )}
    </Card>
  );
}

function EntityRow({
  doc: _doc,
  entityType: _entityType,
  label,
  icon,
  linkedId,
  linkPath,
  suggested,
  onOpen,
}: {
  doc: DocumentResponseDto;
  entityType: EntityExtractionType;
  label: string;
  icon: ReactElement;
  linkedId: string | null;
  linkPath: (id: string) => string;
  suggested: boolean;
  onOpen: () => void;
}): ReactElement {
  if (linkedId) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg bg-muted/50">
        <div className="flex items-center gap-2 text-sm">
          {icon}
          <span>
            {label} <span className="text-muted-foreground">gia importata</span>
          </span>
        </div>
        <Link href={linkPath(linkedId)} className="w-full sm:w-auto">
          <Button size="sm" variant="outline" className="w-full sm:w-auto">
            <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
            Apri
          </Button>
        </Link>
      </div>
    );
  }
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border">
      <div className="flex items-center gap-2 text-sm">
        {icon}
        <span>Importa come {label}</span>
        {suggested && (
          <Badge variant="secondary" className="ml-1">
            Consigliato
          </Badge>
        )}
      </div>
      <Button size="sm" variant={suggested ? 'default' : 'outline'} className="w-full sm:w-auto" onClick={onOpen}>
        <Sparkles className="h-3.5 w-3.5 mr-1.5" />
        Estrai
      </Button>
    </div>
  );
}
