import { useCallback, useEffect, useState } from 'react';
import { startRegistration } from '@simplewebauthn/browser';
import { toast } from 'sonner';
import { api, ApiClientError } from '@/lib/api-client';
import type { PasskeyItem } from '@/app/studio/profilo/_components';

function apiError(err: unknown, fallback: string): string {
  return err instanceof ApiClientError ? err.message : fallback;
}

export interface PasskeysState {
  passkeys: PasskeyItem[];
  passkeysLoading: boolean;
  registerPasskey: () => Promise<void>;
  deletePasskey: (id: string, currentPassword: string) => Promise<void>;
}

export function usePasskeys(): PasskeysState {
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([]);
  const [passkeysLoading, setPasskeysLoading] = useState(true);

  const loadPasskeys = useCallback(async (): Promise<void> => {
    try {
      setPasskeys(await api<PasskeyItem[]>('/auth/me/passkeys'));
    } catch {
      /* ignore */
    } finally {
      setPasskeysLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPasskeys();
  }, [loadPasskeys]);

  const registerPasskey = async (): Promise<void> => {
    try {
      const options = await api<Parameters<typeof startRegistration>[0]['optionsJSON']>('/auth/me/passkeys/register', {
        method: 'POST',
      });
      const credential = await startRegistration({ optionsJSON: options });
      const name = prompt('Nome per questa passkey (es. "MacBook Pro")') ?? 'Passkey';
      await api('/auth/me/passkeys/verify', {
        method: 'POST',
        body: JSON.stringify({ response: credential, name }),
      });
      toast.success('Passkey registrata');
      await loadPasskeys();
    } catch (err) {
      toast.error(apiError(err, 'Errore nella registrazione della passkey'));
    }
  };

  const deletePasskey = async (id: string, currentPassword: string): Promise<void> => {
    try {
      await api(`/auth/me/passkeys/${id}`, {
        method: 'DELETE',
        body: JSON.stringify({ currentPassword }),
      });
      toast.success('Passkey eliminata');
      await loadPasskeys();
    } catch (err) {
      toast.error(apiError(err, 'Errore nella eliminazione'));
    }
  };

  return { passkeys, passkeysLoading, registerPasskey, deletePasskey };
}
