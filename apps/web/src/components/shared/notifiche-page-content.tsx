'use client';

import { type ReactElement, useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Bell,
  BellOff,
  MessageSquare,
  CreditCard,
  CalendarDays,
  FileText,
  CheckCheck,
  Mail,
  Wrench,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/shared/empty-state';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';

import { cn } from '@/lib/utils';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: string;
  date: string;
  read: boolean;
  link?: string;
}

const typeIcons: Record<string, typeof Bell> = {
  ticket: MessageSquare,
  rate: CreditCard,
  assembly: CalendarDays,
  document: FileText,
  communication: Mail,
  maintenance: Wrench,
};

function NotificationCard({ n, onClick }: { n: NotificationItem; onClick: () => void }): ReactElement {
  const Icon = typeIcons[n.type] ?? Bell;
  return (
    <Link
      href={n.link ?? ''}
      onClick={onClick}
      className={cn(
        'block rounded-2xl border transition-all',
        !n.read ? 'border-primary/20 bg-primary/5' : 'border-border bg-card',
      )}
    >
      <div className="flex items-start gap-3 p-4">
        <div
          className={cn(
            'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
            n.read ? 'bg-muted' : 'bg-primary/10',
          )}
        >
          <Icon className={cn('h-5 w-5', n.read ? 'text-muted-foreground' : 'text-primary')} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className={cn('text-sm', n.read ? 'font-medium text-muted-foreground' : 'font-semibold')}>{n.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{n.body}</p>
            </div>
            {!n.read && <div className="h-2.5 w-2.5 rounded-full bg-primary shrink-0 mt-1" />}
          </div>
          <p className="text-xs text-muted-foreground mt-1.5">
            {new Date(n.date).toLocaleDateString('it-IT', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
        </div>
      </div>
    </Link>
  );
}

interface NotifichePageState {
  items: NotificationItem[];
  loading: boolean;
  unreadCount: number;
  setItems: React.Dispatch<React.SetStateAction<NotificationItem[]>>;
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
}

function useNotifiche(): NotifichePageState {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    void api<{ data: NotificationItem[] }>('/notifications?limit=50')
      .then((res) => {
        setItems(res.data);
      })
      .catch(() => {})
      .finally(() => {
        setLoading(false);
      });
    void api<{ count: number }>('/notifications/unread-count')
      .then((res) => {
        setUnreadCount(res.count);
      })
      .catch(() => {});
  }, []);

  return { items, loading, unreadCount, setItems, setUnreadCount };
}

export function NotifichePageContent(): ReactElement {
  const { items, loading, unreadCount, setItems, setUnreadCount } = useNotifiche();

  async function markAllRead(): Promise<void> {
    try {
      await api('/notifications/read-all', { method: 'PATCH' });
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  }

  async function handleClick(id: string): Promise<void> {
    try {
      await api(`/notifications/${id}/read`, { method: 'PATCH' });
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      /* ignore */
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifiche"
        description={unreadCount > 0 ? `${String(unreadCount)} non lette` : 'Tutte lette'}
        actions={
          unreadCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void markAllRead();
              }}
            >
              <CheckCheck className="h-4 w-4 mr-1" />
              Segna tutte
            </Button>
          ) : undefined
        }
      />

      {items.length === 0 ? (
        <EmptyState icon={BellOff} title="Nessuna notifica" description="Non hai notifiche al momento." />
      ) : (
        <div className="space-y-2">
          {items.map((n) => (
            <NotificationCard
              key={n.id}
              n={n}
              onClick={() => {
                void handleClick(n.id);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
