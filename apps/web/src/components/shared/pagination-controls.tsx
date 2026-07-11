'use client';

import { type ReactElement } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
  onPageChange: (page: number) => void;
}

export function PaginationControls({
  page,
  totalPages,
  total,
  hasNext,
  hasPrev,
  onPageChange,
}: PaginationControlsProps): ReactElement | null {
  if (total === 0 || totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex items-center justify-center gap-2 mt-6 pt-4 border-t">
      <Button
        variant="outline"
        size="sm"
        disabled={!hasPrev}
        onClick={() => {
          onPageChange(page - 1);
        }}
      >
        <ChevronLeft className="h-4 w-4 mr-1" />
        Precedente
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={!hasNext}
        onClick={() => {
          onPageChange(page + 1);
        }}
      >
        Successiva
        <ChevronRight className="h-4 w-4 ml-1" />
      </Button>
    </div>
  );
}
