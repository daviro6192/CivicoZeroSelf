import { type ReactElement } from 'react';
import Link from 'next/link';
import { X, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';

function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diff < 60) {
    return 'Ora';
  }
  if (diff < 3600) {
    return `${String(Math.floor(diff / 60))} min fa`;
  }
  if (diff < 86400) {
    return `${String(Math.floor(diff / 3600))} ore fa`;
  }
  if (diff < 172800) {
    return 'Ieri';
  }
  return `${String(Math.floor(diff / 86400))} giorni fa`;
}

interface Notification {
  id: string;
  title: string;
  body: string;
  date: string;
  read: boolean;
  link?: string;
}

interface NotificationDropdownProps {
  notifications: Notification[];
  notificationsPath: string;
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export function NotificationDropdown({
  notifications,
  notificationsPath,
  onClose,
  onMarkRead,
  onMarkAllRead,
}: NotificationDropdownProps): ReactElement {
  const hasUnread = notifications.some((n) => !n.read);
  return (
    <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl border border-gray-200 shadow-lg z-50 animate-fade-in">
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-semibold text-gray-800">Notifiche</h3>
        <div className="flex items-center gap-2">
          {hasUnread && (
            <button onClick={onMarkAllRead} className="text-xs text-primary-500 hover:underline">
              Leggi tutte
            </button>
          )}
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="max-h-64 overflow-y-auto">
        {notifications.slice(0, 5).map((n) => (
          <Link
            key={n.id}
            href={n.link ?? ''}
            onClick={() => {
              onMarkRead(n.id);
              onClose();
            }}
            className={cn(
              'block px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors',
              !n.read && 'bg-primary-50/50',
            )}
          >
            <div className="flex items-start gap-2">
              {!n.read && <span className="h-2 w-2 bg-accent-400 rounded-full mt-1.5 flex-shrink-0" />}
              <div className="min-w-0">
                <p className="text-sm text-gray-700 font-medium truncate">{n.title}</p>
                <p className="text-xs text-gray-500 truncate mt-0.5">{n.body}</p>
                <p className="text-xs text-gray-400 mt-0.5">{timeAgo(n.date)}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>
      <Link
        href={notificationsPath}
        className="flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium text-primary-500 hover:bg-primary-50 transition-colors rounded-b-2xl"
        onClick={onClose}
      >
        Vedi tutte le notifiche
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
