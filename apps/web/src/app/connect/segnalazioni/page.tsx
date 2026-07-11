'use client';

import { type ReactElement } from 'react';
import Link from 'next/link';
import { Plus, Wrench, Volume2, FileText, AlertTriangle, HelpCircle, CalendarDays, TicketCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/shared/status-badge';
import { PaginationControls } from '@/components/shared/pagination-controls';
import type { TicketResponseDto } from '@civicozero/shared/dto/tickets';
import { usePaginatedQuery } from '@/hooks/use-paginated-query';
import { cn } from '@/lib/utils';

const categoryIcons: Record<string, typeof Wrench> = {
  manutenzione: Wrench,
  disturbo: Volume2,
  documenti: FileText,
  strutturale: AlertTriangle,
  altro: HelpCircle,
};

const categoryColors: Record<string, string> = {
  manutenzione: 'bg-blue-50 text-blue-500',
  disturbo: 'bg-amber-50 text-amber-500',
  documenti: 'bg-violet-50 text-violet-500',
  strutturale: 'bg-red-50 text-red-500',
  altro: 'bg-muted text-muted-foreground',
};

function TicketCard({ ticket }: { ticket: TicketResponseDto }): ReactElement {
  const CatIcon = categoryIcons[ticket.category] ?? HelpCircle;
  const catColor = categoryColors[ticket.category] ?? 'bg-muted text-muted-foreground';
  return (
    <Link href={`/connect/segnalazioni/${ticket.id}`}>
      <div className="rounded-2xl bg-card border shadow-sm p-4 mb-3 hover:shadow-md transition-shadow">
        <div className="flex items-start gap-3">
          <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center shrink-0', catColor)}>
            <CatIcon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <StatusBadge status={ticket.status} className="mb-1.5" />
            <h3 className="text-sm font-semibold leading-tight line-clamp-2">{ticket.title}</h3>
            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{ticket.description}</p>
            <div className="flex items-center gap-3 mt-2.5">
              <Badge variant="secondary">{ticket.category}</Badge>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5" />
                {new Date(ticket.createdAt).toLocaleDateString('it-IT')}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

function EmptyTickets(): ReactElement {
  return (
    <div className="text-center py-16">
      <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
        <TicketCheck className="h-10 w-10 text-primary/40" />
      </div>
      <p className="text-lg font-semibold">Nessuna segnalazione</p>
      <p className="text-sm text-muted-foreground mt-1 max-w-xs mx-auto">Non hai ancora aperto nessuna segnalazione.</p>
    </div>
  );
}

export default function SegnalazioniPage(): ReactElement {
  const {
    data: myTickets,
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    setPage,
  } = usePaginatedQuery<TicketResponseDto>({
    endpoint: '/tickets',
    errorMessage: 'Errore nel caricamento delle segnalazioni',
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Segnalazioni</h1>
        <p className="text-sm text-muted-foreground mt-0.5">Le tue segnalazioni al condominio</p>
      </div>

      {myTickets.length === 0 ? (
        <EmptyTickets />
      ) : (
        <>
          <div className="space-y-3">
            {myTickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} />
            ))}
          </div>
          <PaginationControls
            page={page}
            totalPages={totalPages}
            total={total}
            limit={limit}
            hasNext={hasNext}
            hasPrev={hasPrev}
            onPageChange={setPage}
          />
        </>
      )}

      <Link
        href="/connect/segnalazioni/nuova"
        className="fixed bottom-20 xl:bottom-8 right-4 sm:right-6 z-40 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg flex items-center justify-center hover:bg-primary/90 transition-all"
        aria-label="Nuova Segnalazione"
      >
        <Plus className="h-7 w-7" />
      </Link>
    </div>
  );
}
