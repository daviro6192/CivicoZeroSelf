'use client';

import { type ReactElement, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { preserveScroll } from '@/lib/preserve-scroll';

import { MovimentiTab } from '@/app/studio/finanze/_components/movimenti-tab';
import { ContabilitaTab } from '@/app/studio/finanze/_components/contabilita-tab';
import { FattureTab } from '@/app/studio/finanze/_components/fatture-tab';
import { RateTab } from '@/app/studio/finanze/_components/rate-tab';
import { PreventiviTab } from '@/app/studio/finanze/_components/preventivi-tab';
import { RendicontoTab } from '@/app/studio/finanze/_components/rendiconto-tab';
import { NoteCreditoTab } from '@/app/studio/finanze/_components/note-credito-tab';
import { F24Tab } from '@/app/studio/finanze/_components/f24-tab';
import { FiscaleTab } from '@/app/studio/finanze/_components/fiscale-tab';

// mirrors the tab set of the main finance page, filtered to the current building
const SUB_TABS = [
  { id: 'movimenti', label: 'Movimenti' },
  { id: 'contabilita', label: 'Contabilità' },
  { id: 'fatture', label: 'Fatture' },
  { id: 'rate', label: 'Rate' },
  { id: 'preventivi', label: 'Bilanci' },
  { id: 'rendiconto', label: 'Rendiconti' },
  { id: 'note-credito', label: 'Note Credito' },
  { id: 'f24', label: 'F24' },
  { id: 'fiscale', label: 'Fiscale' },
] as const;

type SubTabId = (typeof SUB_TABS)[number]['id'];

function isValidSub(v: string): v is SubTabId {
  return SUB_TABS.some((t) => t.id === v);
}

// keep the secondary tab in the url alongside the parent `tab=finanze` param
function syncSubParam(sub: string): void {
  const url = new URL(window.location.href);
  url.searchParams.set('sub', sub);
  window.history.replaceState(null, '', url.toString());
}

function SubTabNav({ active, onSelect }: { active: string; onSelect: (id: string) => void }): ReactElement {
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden [mask-image:linear-gradient(to_right,black_calc(100%-16px),transparent)] sm:[mask-image:none]">
      {SUB_TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => {
            onSelect(t.id);
          }}
          className={cn(
            'px-3.5 py-1.5 text-sm font-medium rounded-full whitespace-nowrap transition-all flex-shrink-0',
            active === t.id
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'bg-background text-muted-foreground border hover:bg-muted',
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function SubTabContent({ sub, buildingId }: { sub: SubTabId; buildingId: string }): ReactElement {
  const byTab: Record<SubTabId, ReactElement> = {
    movimenti: <MovimentiTab selectedBuilding={buildingId} />,
    contabilita: <ContabilitaTab selectedBuilding={buildingId} />,
    fatture: <FattureTab selectedBuilding={buildingId} />,
    rate: <RateTab selectedBuilding={buildingId} />,
    preventivi: <PreventiviTab selectedBuilding={buildingId} />,
    rendiconto: <RendicontoTab selectedBuilding={buildingId} />,
    'note-credito': <NoteCreditoTab selectedBuilding={buildingId} />,
    f24: <F24Tab selectedBuilding={buildingId} />,
    fiscale: <FiscaleTab selectedBuilding={buildingId} />,
  };
  return byTab[sub];
}

export function FinanzeSubTabs({ buildingId }: { buildingId: string }): ReactElement {
  const searchParams = useSearchParams();
  const urlSub = searchParams.get('sub') ?? '';
  const [sub, setSub] = useState<SubTabId>(isValidSub(urlSub) ? urlSub : 'movimenti');

  const onSelect = preserveScroll((id: string): void => {
    if (isValidSub(id)) {
      setSub(id);
      syncSubParam(id);
    }
  });

  return (
    <div className="space-y-4">
      <SubTabNav active={sub} onSelect={onSelect} />
      <SubTabContent sub={sub} buildingId={buildingId} />
    </div>
  );
}
