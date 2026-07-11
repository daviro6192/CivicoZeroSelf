'use client';

import { type ReactElement } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { preserveScroll } from '@/lib/preserve-scroll';
import { MovimentiTab } from './movimenti-tab';
import { ContabilitaTab } from './contabilita-tab';
import { FattureTab } from './fatture-tab';
import { RateTab } from './rate-tab';
import { PreventiviTab } from './preventivi-tab';
import { RendicontoTab } from './rendiconto-tab';
import { NoteCreditoTab } from './note-credito-tab';
import { F24Tab } from './f24-tab';
import { FiscaleTab } from './fiscale-tab';

export function FinanceTabs({
  selectedBuilding,
  activeTab,
  setActiveTab,
}: {
  selectedBuilding: string;
  activeTab: string;
  setActiveTab: (v: string) => void;
}): ReactElement {
  return (
    <Tabs value={activeTab} onValueChange={preserveScroll(setActiveTab)}>
      <TabsList className="mb-6">
        <TabsTrigger value="movimenti">Movimenti</TabsTrigger>
        <TabsTrigger value="contabilita" title="Prima nota, piano dei conti e rendiconto in partita doppia">
          Contabilità
        </TabsTrigger>
        <TabsTrigger value="fatture">Fatture</TabsTrigger>
        <TabsTrigger value="rate">Rate</TabsTrigger>
        <TabsTrigger value="preventivi" title="Preventivi e consuntivi, ripartizione spese e per condomino">
          Bilanci
        </TabsTrigger>
        <TabsTrigger value="rendiconto" title="Rendiconti annuali ufficiali approvati in assemblea">
          Rendiconti
        </TabsTrigger>
        <TabsTrigger value="note-credito">Note Credito</TabsTrigger>
        <TabsTrigger value="f24" title="Ritenute da versare e modelli F24 generati">
          F24
        </TabsTrigger>
        <TabsTrigger value="fiscale" title="Adempimenti annuali: CU, 770, quadro AC, detrazioni e tasse locali">
          Fiscale
        </TabsTrigger>
      </TabsList>
      <TabsContent value="movimenti">
        <MovimentiTab selectedBuilding={selectedBuilding} />
      </TabsContent>
      <TabsContent value="contabilita">
        <ContabilitaTab selectedBuilding={selectedBuilding} />
      </TabsContent>
      <TabsContent value="fatture">
        <FattureTab selectedBuilding={selectedBuilding} />
      </TabsContent>
      <TabsContent value="rate">
        <RateTab selectedBuilding={selectedBuilding} onSwitchTab={setActiveTab} />
      </TabsContent>
      <TabsContent value="preventivi">
        <PreventiviTab selectedBuilding={selectedBuilding} />
      </TabsContent>
      <TabsContent value="rendiconto">
        <RendicontoTab selectedBuilding={selectedBuilding} />
      </TabsContent>
      <TabsContent value="note-credito">
        <NoteCreditoTab selectedBuilding={selectedBuilding} />
      </TabsContent>
      <TabsContent value="f24">
        <F24Tab selectedBuilding={selectedBuilding} />
      </TabsContent>
      <TabsContent value="fiscale">
        <FiscaleTab selectedBuilding={selectedBuilding} />
      </TabsContent>
    </Tabs>
  );
}
