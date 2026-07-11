import { type ReactElement } from 'react';
import Link from 'next/link';
import { Building2, Users, Wrench, Bell, UserCircle, Send, Briefcase, type LucideIcon } from 'lucide-react';
import { PageHeader } from '@/components/shared/page-header';
import { Card } from '@/components/ui/card';

interface MoreItem {
  href: string;
  icon: LucideIcon;
  label: string;
}

interface MoreSection {
  label: string;
  items: MoreItem[];
}

const SECTIONS: MoreSection[] = [
  {
    label: 'Comunità',
    items: [
      { href: '/connect/immobili', icon: Building2, label: 'I Miei Immobili' },
      { href: '/connect/studio', icon: Briefcase, label: 'Il Mio Amministratore' },
      { href: '/connect/assemblee', icon: Users, label: 'Assemblee' },
      { href: '/connect/interventi', icon: Wrench, label: 'Interventi' },
      { href: '/connect/comunicazioni', icon: Send, label: 'Comunicazioni' },
    ],
  },
  {
    label: 'Account',
    items: [
      { href: '/connect/notifiche', icon: Bell, label: 'Notifiche' },
      { href: '/connect/profilo', icon: UserCircle, label: 'Profilo' },
    ],
  },
];

export default function ConnectMorePage(): ReactElement {
  return (
    <div>
      <PageHeader title="Altro" description="Tutte le sezioni del tuo portale" />
      <div className="space-y-6">
        {SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1 mb-2">
              {section.label}
            </p>
            <Card className="divide-y">
              {section.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors first:rounded-t-xl last:rounded-b-xl"
                >
                  <div className="h-9 w-9 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
                    <item.icon className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-sm font-medium">{item.label}</span>
                </Link>
              ))}
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
}
