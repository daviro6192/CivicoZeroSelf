'use client';

import { type ReactElement, type ReactNode, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BottomNav } from '@/components/layout/bottom-nav';
import { useAuth } from '@/context/auth-context';
import { AdminSidebar, AdminHeader } from './_components';

interface AdminLayoutProps {
  children: ReactNode;
}

function AdminAccessGuard({ children }: { children: ReactNode }): ReactElement {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = auth.user?.role === 'superuser';

  useEffect(() => {
    if (auth.isLoading) {
      return;
    }
    if (!allowed) {
      router.replace(`/login?reason=forbidden&redirect=${encodeURIComponent(pathname)}`);
    }
  }, [auth.isLoading, allowed, pathname, router]);

  if (auth.isLoading || !allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  return <>{children}</>;
}

export default function AdminLayout({ children }: AdminLayoutProps): ReactElement {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <AdminAccessGuard>
      <div className="min-h-screen bg-gray-100">
        <div className="hidden md:block">
          <AdminSidebar
            collapsed={collapsed}
            onToggle={() => {
              setCollapsed(!collapsed);
            }}
          />
        </div>

        <div className={cn('transition-all duration-300', collapsed ? 'md:ml-16' : 'md:ml-56')}>
          <AdminHeader collapsed={collapsed} />

          <main className="p-4 md:p-8 pb-20 md:pb-8 bg-gray-50 min-h-[calc(100vh-56px)]">{children}</main>
        </div>

        <BottomNav portal="admin" />
      </div>
    </AdminAccessGuard>
  );
}
