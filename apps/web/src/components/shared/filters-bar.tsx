import { type ReactElement, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FiltersBarProps {
  search?: ReactNode;
  filters?: ReactNode;
  className?: string;
}

export function FiltersBar({ search, filters, className }: FiltersBarProps): ReactElement {
  return (
    <div className={cn('space-y-3 mb-6 sm:flex sm:gap-3 sm:space-y-0', className)}>
      {search && <div className="sm:flex-1 sm:min-w-0">{search}</div>}
      {filters && <div className="flex flex-col gap-2 sm:contents [&>*]:w-full sm:[&>*]:w-auto">{filters}</div>}
    </div>
  );
}
