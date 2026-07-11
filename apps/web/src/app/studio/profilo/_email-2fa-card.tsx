'use client';

import { type ReactElement, useState } from 'react';
import { Mail, CheckCircle, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PASSWORD_MAX, PASSWORD_MIN } from '@/lib/validators';

import { TextField } from '@/components/ui/text-field';
interface Email2faCardProps {
  enabled: boolean;
  onToggle: (enabled: boolean, currentPassword: string) => Promise<void>;
}

export function Email2faCard({ enabled, onToggle }: Email2faCardProps): ReactElement {
  const [currentPassword, setCurrentPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handle = async (): Promise<void> => {
    if (!currentPassword) {
      return;
    }
    setBusy(true);
    try {
      await onToggle(!enabled, currentPassword);
      setCurrentPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between w-full gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div className="min-w-0">
              <CardTitle className="break-words">Verifica via email</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5 break-words">
                Codice OTP inviato per email all&apos;accesso
              </p>
            </div>
          </div>
          {enabled ? (
            <Badge className="bg-emerald-100 text-emerald-700 shrink-0 self-start whitespace-nowrap">
              <CheckCircle className="h-3 w-3 mr-1" />
              Attiva
            </Badge>
          ) : (
            <Badge variant="secondary" className="shrink-0 self-start whitespace-nowrap">
              Disattivata
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <TextField
          label="Password attuale"
          type="password"
          value={currentPassword}
          placeholder="Conferma la password"
          maxLength={PASSWORD_MAX}
          minLength={PASSWORD_MIN}
          onChange={(e) => {
            setCurrentPassword(e.target.value);
          }}
          inputClassName="mt-1.5"
        />
      </CardContent>
      <CardFooter>
        <Button
          variant={enabled ? 'destructive' : 'default'}
          disabled={busy || !currentPassword}
          onClick={() => {
            void handle();
          }}
        >
          {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {enabled ? 'Disattiva email 2FA' : 'Attiva email 2FA'}
        </Button>
      </CardFooter>
    </Card>
  );
}
