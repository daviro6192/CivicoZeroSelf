'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface BulkImportLinkProps {
  buildingId?: string;
  label?: string;
  size?: 'default' | 'sm';
  variant?: 'default' | 'outline' | 'ghost';
  className?: string;
}

export function BulkImportLink({
  buildingId,
  label = 'Importa file',
  size = 'default',
  variant = 'outline',
  className,
}: BulkImportLinkProps): ReactElement {
  const href = buildingId ? `/studio/condomini/import?buildingId=${buildingId}` : '/studio/condomini/import';

  return (
    <Link href={href}>
      <Button variant={variant} size={size} className={className}>
        <Upload className="h-4 w-4 mr-2" />
        {label}
      </Button>
    </Link>
  );
}
