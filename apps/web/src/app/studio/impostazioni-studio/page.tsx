'use client';

import { type ReactElement } from 'react';
import { Lock } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shared/page-header';
import { PlanGate } from '@/components/shared/plan-gate';
import { useStudioPlan } from '@/hooks/use-studio-plan';
import {
  AgencyTab,
  StaffTab,
  SmtpTab,
  BrandingTab,
  LegalTab,
  BillingTab,
  TemplateEmailTab,
  EmailQueueTab,
} from './_components';
import { useAgency, useStaff, useSmtp, useBranding } from './_settings-data';
import { AiUsageTab } from './_ai-usage-tab';

function SettingsTabsList({
  commsLocked,
  smtpLocked,
  aiLocked,
}: {
  commsLocked: boolean;
  smtpLocked: boolean;
  aiLocked: boolean;
}): ReactElement {
  return (
    <TabsList>
      <TabsTrigger value="agenzia">Agenzia</TabsTrigger>
      <TabsTrigger value="staff">Staff</TabsTrigger>
      <TabsTrigger value="branding">Branding</TabsTrigger>
      <TabsTrigger value="legale">Documenti Legali</TabsTrigger>
      <TabsTrigger value="fatturazione">Fatturazione</TabsTrigger>
      <TabsTrigger value="smtp">
        SMTP
        {smtpLocked && <Lock className="h-3 w-3" />}
      </TabsTrigger>
      <TabsTrigger value="template">
        Template Email
        {commsLocked && <Lock className="h-3 w-3" />}
      </TabsTrigger>
      <TabsTrigger value="coda">
        Coda Email
        {commsLocked && <Lock className="h-3 w-3" />}
      </TabsTrigger>
      <TabsTrigger value="ai">
        Consumo AI
        {aiLocked && <Lock className="h-3 w-3" />}
      </TabsTrigger>
    </TabsList>
  );
}

function CoreSettingsTabs({
  ag,
  staff,
  smtp,
  brand,
}: {
  ag: ReturnType<typeof useAgency>;
  staff: ReturnType<typeof useStaff>;
  smtp: ReturnType<typeof useSmtp>;
  brand: ReturnType<typeof useBranding>;
}): ReactElement {
  return (
    <>
      <TabsContent value="agenzia">
        {ag.loading ? null : (
          <AgencyTab
            agency={ag.agency}
            onChange={ag.onChange}
            onSave={() => {
              void ag.save();
            }}
            saving={ag.saving}
          />
        )}
      </TabsContent>
      <TabsContent value="staff">
        <StaffTab
          members={staff.members}
          loading={staff.loading}
          onInvite={staff.invite}
          onRemove={staff.remove}
          onResendInvite={staff.resend}
        />
      </TabsContent>
      <TabsContent value="smtp">
        <PlanGate feature="lo SMTP personalizzato" module="moduleSmtpCustom">
          <SmtpTab
            config={smtp.config}
            onChange={smtp.onChange}
            onSave={() => {
              void smtp.save();
            }}
            saving={smtp.saving}
            loading={smtp.loading}
          />
        </PlanGate>
      </TabsContent>
      <TabsContent value="branding">
        <BrandingTab
          branding={brand.branding}
          onChange={brand.onChange}
          onSave={() => {
            void brand.save();
          }}
          saving={brand.saving}
          loading={brand.loading}
        />
      </TabsContent>
    </>
  );
}

function MiscSettingsTabs(): ReactElement {
  return (
    <>
      <TabsContent value="legale">
        <LegalTab />
      </TabsContent>
      <TabsContent value="fatturazione">
        <BillingTab />
      </TabsContent>
      <TabsContent value="template">
        <PlanGate feature="i template email" module="moduleCommunications">
          <TemplateEmailTab />
        </PlanGate>
      </TabsContent>
      <TabsContent value="coda">
        <PlanGate feature="la coda email" module="moduleCommunications">
          <EmailQueueTab />
        </PlanGate>
      </TabsContent>
      <TabsContent value="ai">
        <PlanGate feature="il consumo AI" module="moduleAi">
          <AiUsageTab />
        </PlanGate>
      </TabsContent>
    </>
  );
}

export default function StudioSettingsPage(): ReactElement {
  const ag = useAgency();
  const staff = useStaff();
  const smtp = useSmtp();
  const brand = useBranding();
  const { hasModule } = useStudioPlan();
  const commsLocked = !hasModule('moduleCommunications');
  const smtpLocked = !hasModule('moduleSmtpCustom');
  const aiLocked = !hasModule('moduleAi');

  return (
    <div>
      <PageHeader title="Impostazioni Studio" description="Configura il tuo studio di amministrazione" />
      <Tabs defaultValue="agenzia" className="space-y-6">
        <SettingsTabsList commsLocked={commsLocked} smtpLocked={smtpLocked} aiLocked={aiLocked} />
        <CoreSettingsTabs ag={ag} staff={staff} smtp={smtp} brand={brand} />
        <MiscSettingsTabs />
      </Tabs>
    </div>
  );
}
