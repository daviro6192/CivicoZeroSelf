'use client';

import { type ReactElement } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface ProfileUser {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

export function ProfileSection({ user }: { user: ProfileUser | null }): ReactElement {
  if (!user) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">Caricamento profilo...</CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          Account superadmin
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <ProfileField label="Nome">{user.firstName}</ProfileField>
        <ProfileField label="Cognome">{user.lastName}</ProfileField>
        <ProfileField label="Email">{user.email}</ProfileField>
        <ProfileField label="Ruolo">
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
            {user.role}
          </Badge>
        </ProfileField>
        <p className="text-xs text-muted-foreground pt-2">
          Per cambiare email contatta un altro superadmin o usa il flusso di recupero password.
        </p>
      </CardContent>
    </Card>
  );
}

function ProfileField({ label, children }: { label: string; children: React.ReactNode }): ReactElement {
  return (
    <div className="grid grid-cols-3 gap-4 items-center">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      <div className="col-span-2 text-sm min-w-0 break-words">{children}</div>
    </div>
  );
}
