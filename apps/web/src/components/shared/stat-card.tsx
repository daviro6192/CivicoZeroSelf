import { type ReactElement } from 'react';
import Link from 'next/link';
import { type LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  className?: string;
  href?: string;
  iconBg?: string;
}

export function StatCard({
  icon: Icon,
  label,
  value,
  className,
  href,
  iconBg = 'bg-primary',
}: StatCardProps): ReactElement {
  const card = (
    <Card
      className={cn('border-gray-200', href && 'hover:shadow-md hover:border-primary/30 transition-all', className)}
    >
      <CardContent className="pt-6 pb-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground line-clamp-2">{label}</p>
          <div
            className={cn(
              'h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm text-white',
              iconBg,
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
        <p className="text-3xl font-bold truncate">{value}</p>
      </CardContent>
    </Card>
  );
  if (href) {
    return (
      <Link href={href} className="block">
        {card}
      </Link>
    );
  }
  return card;
}
