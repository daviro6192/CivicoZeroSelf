import { type ReactElement } from 'react';
import Link from 'next/link';
import {
  UserCircle,
  FolderOpen,
  Users,
  Wallet,
  AlertTriangle,
  Wrench,
  Truck,
  Send,
  CreditCard,
  Settings,
  HelpCircle,
  Bell,
  type LucideIcon,
} from 'lucide-react';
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
    label: '',
    items: [
      { href: '/studio/condomini', icon: UserCircle, label: 'Condomini' },
      { href: '/studio/documenti', icon: FolderOpen, label: 'Documenti' },
      { href: '/studio/assemblee', icon: Users, label: 'Assemblee' },
    ],
  },
  {
    label: 'Economia',
    items: [
      { href: '/studio/finanze', icon: Wallet, label: 'Finanze' },
      { href: '/studio/morosita', icon: AlertTriangle, label: 'Morosità' },
    ],
  },
  {
    label: 'Operativo',
    items: [
      { href: '/studio/interventi', icon: Wrench, label: 'Interventi' },
      { href: '/studio/fornitori', icon: Truck, label: 'Fornitori' },
      { href: '/studio/comunicazioni', icon: Send, label: 'Comunicazioni' },
    ],
  },
  {
    label: 'Account',
    items: [
      { href: '/studio/notifiche', icon: Bell, label: 'Notifiche' },
      { href: '/studio/profilo', icon: UserCircle, label: 'Profilo' },
      { href: '/studio/abbonamento', icon: CreditCard, label: 'Abbonamento' },
      { href: '/studio/impostazioni-studio', icon: Settings, label: 'Impostazioni Studio' },
      { href: '/studio/aiuto', icon: HelpCircle, label: 'Aiuto' },
    ],
  },
];

export default function StudioMorePage(): ReactElement {
  return (
    <div>
      <PageHeader title="Altro" description="Tutte le sezioni dello studio" />
      <div className="space-y-6">
        {SECTIONS.map((section) => (
          <div key={section.label || section.items[0]?.href || 'section'}>
            {section.label.length > 0 && (
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1 mb-2">
                {section.label}
              </p>
            )}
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
