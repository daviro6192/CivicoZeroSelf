'use client';

import { type ReactElement, useState, useRef, useEffect, useCallback } from 'react';
import { Bell } from 'lucide-react';
import { api } from '@/lib/api-client';
import { NotificationDropdown } from './_notification-bell-components';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  date: string;
  read: boolean;
  link?: string;
}

interface NotificationBellProps {
  notificationsPath?: string;
}

export function NotificationBell({ notificationsPath = '/studio/notifiche' }: NotificationBellProps): ReactElement {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const load = useCallback((): void => {
    void api<{ count: number }>('/notifications/unread-count')
      .then((r) => {
        setUnread(r.count);
      })
      .catch(() => {});
    void api<{ data: NotificationItem[] }>('/notifications?limit=5')
      .then((r) => {
        setItems(r.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  const unreadCount = unread;

  function handleMouseEnter(): void {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setOpen(true);
  }

  function handleMouseLeave(): void {
    timeoutRef.current = setTimeout(() => {
      setOpen(false);
    }, 200);
  }

  return (
    <div className="relative" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}>
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
        }}
        className="relative h-9 w-9 flex items-center justify-center rounded-xl hover:bg-gray-100 transition-colors"
        aria-label="Notifiche"
        aria-expanded={open}
      >
        <Bell className="h-5 w-5 text-gray-600" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 h-4 w-4 bg-accent-400 rounded-full text-[10px] font-bold text-white flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <NotificationDropdown
          notifications={items}
          notificationsPath={notificationsPath}
          onClose={() => {
            setOpen(false);
          }}
          onMarkRead={(id) => {
            void api(`/notifications/${id}/read`, { method: 'PATCH' }).catch(() => {});
            setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
            setUnread((c) => Math.max(0, c - 1));
          }}
          onMarkAllRead={() => {
            void api('/notifications/read-all', { method: 'PATCH' }).catch(() => {});
            setItems((prev) => prev.map((n) => ({ ...n, read: true })));
            setUnread(0);
          }}
        />
      )}
    </div>
  );
}
