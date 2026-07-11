'use client';

import { type ReactElement } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageHeader } from '@/components/shared/page-header';
import { useAuth } from '@/context/auth-context';
import { useAccountSecurity } from '@/hooks/use-account-security';
import { SecurityTab } from '@/app/studio/profilo/_components';
import { ProfileSection } from './_components';

export default function AdminProfiloPage(): ReactElement {
  const auth = useAuth();
  const security = useAccountSecurity();

  return (
    <div>
      <PageHeader title="Il tuo profilo" description="Gestisci il tuo account superadmin" />
      <Tabs defaultValue="profilo" className="space-y-6">
        <TabsList>
          <TabsTrigger value="profilo">Profilo</TabsTrigger>
          <TabsTrigger value="sicurezza">Sicurezza</TabsTrigger>
        </TabsList>
        <TabsContent value="profilo">
          <ProfileSection user={auth.user} />
        </TabsContent>
        <TabsContent value="sicurezza">
          <SecurityTab
            sessions={security.sessions}
            sessionsLoading={security.loading}
            totpEnabled={auth.user?.totpEnabled ?? false}
            email2faEnabled={auth.user?.email2faEnabled ?? false}
            onPasswordChange={security.changePassword}
            onSessionRevoke={security.revokeSession}
            onTotpSetup={security.setupTotp}
            onTotpVerify={security.verifyTotp}
            onTotpDisable={security.disableTotp}
            onEmail2faToggle={security.toggleEmail2fa}
            passkeys={security.passkeys}
            passkeysLoading={security.passkeysLoading}
            onPasskeyRegister={security.registerPasskey}
            onPasskeyDelete={security.deletePasskey}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
