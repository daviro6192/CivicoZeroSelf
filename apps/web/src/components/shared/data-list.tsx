import { type ReactElement, type ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface DataListColumn<T> {
  header: string;
  cell: (item: T) => ReactNode;
  className?: string;
  headerClassName?: string;
}

interface DataListProps<T> {
  data: T[];
  columns: DataListColumn<T>[];
  renderMobile: (item: T) => ReactNode;
  rowKey: (item: T) => string;
  onRowClick?: (item: T) => void;
  mobileClassName?: string;
}

export function DataList<T>(props: DataListProps<T>): ReactElement {
  return (
    <>
      <DataListMobile {...props} />
      <DataListDesktop {...props} />
    </>
  );
}

function DataListMobile<T>(props: DataListProps<T>): ReactElement {
  const { data, renderMobile, rowKey, onRowClick, mobileClassName } = props;
  const renderRow = (item: T): ReactElement => (
    <Card
      key={rowKey(item)}
      className={cn('p-4 transition-all', onRowClick && 'cursor-pointer hover:shadow-md hover:border-primary/30')}
      onClick={onRowClick ? (): void => { onRowClick(item); } : undefined}
    >
      {renderMobile(item)}
    </Card>
  );
  return <div className={cn('space-y-3 md:hidden', mobileClassName)}>{data.map(renderRow)}</div>;
}

function DataListDesktop<T>({ data, columns, rowKey, onRowClick }: DataListProps<T>): ReactElement {
  const renderHeader = (col: DataListColumn<T>, i: number): ReactElement => (
    <TableHead key={`h-${String(i)}`} className={col.headerClassName}>
      {col.header}
    </TableHead>
  );
  function makeCellRenderer(item: T): (col: DataListColumn<T>, i: number) => ReactElement {
    return (col, i) => (
      <TableCell key={`c-${String(i)}`} className={col.className}>
        {col.cell(item)}
      </TableCell>
    );
  }
  const renderRow = (item: T): ReactElement => (
    <TableRow
      key={rowKey(item)}
      className={onRowClick ? 'cursor-pointer' : undefined}
      onClick={onRowClick ? (): void => { onRowClick(item); } : undefined}
    >
      {columns.map(makeCellRenderer(item))}
    </TableRow>
  );
  return (
    <div className="hidden md:block">
      <Table>
        <TableHeader>
          <TableRow>{columns.map(renderHeader)}</TableRow>
        </TableHeader>
        <TableBody>{data.map(renderRow)}</TableBody>
      </Table>
    </div>
  );
}
