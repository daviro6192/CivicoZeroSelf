'use client';

import { type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { DataList, type DataListColumn } from '@/components/shared/data-list';

function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${String(bytes)} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface Document {
  id: string;
  name: string;
  category: string;
  size: number;
  buildingName?: string;
  createdAt: string;
}

interface DocumentsTableProps {
  filtered: Document[];
}

const COLUMNS: DataListColumn<Document>[] = [
  { header: 'Nome', cell: (d) => <span className="font-medium">{d.name}</span> },
  { header: 'Categoria', cell: (d) => <Badge variant="secondary">{d.category}</Badge> },
  { header: 'Dimensione', cell: (d) => <span className="text-muted-foreground">{formatSize(d.size)}</span> },
  { header: 'Immobile', cell: (d) => d.buildingName },
  {
    header: 'Data',
    cell: (d) => <span className="text-muted-foreground">{new Date(d.createdAt).toLocaleDateString('it-IT')}</span>,
  },
];

function renderMobile(d: Document): ReactElement {
  return (
    <>
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-semibold flex-1 min-w-0">{d.name}</p>
        <Badge variant="secondary" className="shrink-0">
          {d.category}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground truncate">{d.buildingName}</p>
      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
        <span>{formatSize(d.size)}</span>
        <span>{new Date(d.createdAt).toLocaleDateString('it-IT')}</span>
      </div>
    </>
  );
}

export function DocumentsTable({ filtered }: DocumentsTableProps): ReactElement {
  const router = useRouter();
  return (
    <DataList
      data={filtered}
      columns={COLUMNS}
      rowKey={(d) => d.id}
      onRowClick={(d) => {
        router.push(`/studio/documenti/${d.id}`);
      }}
      renderMobile={renderMobile}
    />
  );
}
