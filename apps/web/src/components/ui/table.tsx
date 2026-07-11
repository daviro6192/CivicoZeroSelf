import { type ReactElement, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TableProps {
  className?: string;
  children: ReactNode;
}

export function Table({ className, children }: TableProps): ReactElement {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-gray-200">
      <table className={cn('w-full text-sm', className)}>{children}</table>
    </div>
  );
}

interface TableSectionProps {
  className?: string;
  children: ReactNode;
}

export function TableHeader({ className, children }: TableSectionProps): ReactElement {
  return <thead className={cn('bg-gray-50 border-b border-gray-200', className)}>{children}</thead>;
}

export function TableBody({ className, children }: TableSectionProps): ReactElement {
  return <tbody className={cn('divide-y divide-gray-100', className)}>{children}</tbody>;
}

export function TableFooter({ className, children }: TableSectionProps): ReactElement {
  return <tfoot className={cn('border-t bg-gray-50 font-medium', className)}>{children}</tfoot>;
}

interface TableRowProps {
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}

export function TableRow({ className, onClick, children }: TableRowProps): ReactElement {
  return (
    <tr
      className={cn('transition-colors duration-100', onClick && 'cursor-pointer hover:bg-gray-50', className)}
      onClick={onClick}
    >
      {children}
    </tr>
  );
}

type SortDirection = 'asc' | 'desc' | false;

function getSortArrow(sorted?: SortDirection): string {
  if (sorted === 'asc') {
    return '\u2191';
  }
  if (sorted === 'desc') {
    return '\u2193';
  }
  return '\u2195';
}

interface TableHeadProps {
  className?: string;
  children?: ReactNode;
  sortable?: boolean;
  sorted?: SortDirection;
  onSort?: () => void;
}

export function TableHead({ className, sortable, sorted, onSort, children }: TableHeadProps): ReactElement {
  return (
    <th
      className={cn(
        'px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide',
        sortable && 'cursor-pointer select-none hover:text-gray-700 group',
        className,
      )}
      onClick={sortable ? onSort : undefined}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        {sortable && (
          <span
            className={cn(
              'text-[10px] transition-opacity',
              sorted ? 'opacity-100' : 'opacity-0 group-hover:opacity-40',
            )}
          >
            {getSortArrow(sorted)}
          </span>
        )}
      </span>
    </th>
  );
}

interface TableCellProps {
  className?: string;
  children?: ReactNode;
  mono?: boolean;
  colSpan?: number;
}

export function TableCell({ className, mono, colSpan, children }: TableCellProps): ReactElement {
  return (
    <td colSpan={colSpan} className={cn('px-4 py-3 text-gray-700', mono && 'font-mono font-semibold', className)}>
      {children}
    </td>
  );
}

interface TableCaptionProps {
  className?: string;
  children: ReactNode;
}

export function TableCaption({ className, children }: TableCaptionProps): ReactElement {
  return <caption className={cn('mt-4 text-sm text-gray-500', className)}>{children}</caption>;
}
