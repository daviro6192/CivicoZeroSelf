'use client';

import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { api, ApiClientError } from '@/lib/api-client';
import type { Agency, StaffMember, SmtpConfig, BrandingConfig } from './_components';

interface StudioResponse {
  id: string;
  name: string;
  city?: string;
  address?: string;
  phone?: string;
  email?: string;
  pec?: string;
  website?: string;
  piva?: string;
  codiceFiscale?: string;
  plan: string;
}

function showError(err: unknown, fallback: string): void {
  if (err instanceof ApiClientError) {
    return;
  }
  toast.error(fallback);
}

const emptyAgency: Agency = {
  name: '',
  piva: '',
  codiceFiscale: '',
  address: '',
  phone: '',
  email: '',
  pec: '',
  website: '',
};

const emptySmtp: SmtpConfig = {
  enabled: false,
  host: '',
  port: '',
  username: '',
  fromEmail: '',
  fromName: '',
};

const emptyBranding: BrandingConfig = {
  primaryColor: '#6366f1',
  secondaryColor: '#8b5cf6',
};

interface StudioBrandingResponse {
  brandingConfig?: { primaryColor?: string; secondaryColor?: string } | null;
}

interface UseAgencyResult {
  agency: Agency;
  loading: boolean;
  saving: boolean;
  onChange: (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  save: () => Promise<void>;
}

interface UseStaffResult {
  members: StaffMember[];
  loading: boolean;
  invite: (email: string, firstName: string, lastName: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  resend: (id: string) => Promise<void>;
}

interface UseSmtpResult {
  config: SmtpConfig;
  loading: boolean;
  saving: boolean;
  onChange: (field: keyof SmtpConfig, value: string | boolean) => void;
  save: () => Promise<void>;
}

interface UseBrandingResult {
  branding: BrandingConfig;
  loading: boolean;
  saving: boolean;
  onChange: (field: keyof BrandingConfig, value: string) => void;
  save: () => Promise<void>;
}

export function useAgency(): UseAgencyResult {
  const [agency, setAgency] = useState(emptyAgency);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async (): Promise<void> => {
      try {
        const s = await api<StudioResponse>('/studio');
        setAgency({
          name: s.name,
          piva: s.piva ?? '',
          codiceFiscale: s.codiceFiscale ?? '',
          address: s.address ?? '',
          phone: s.phone ?? '',
          email: s.email ?? '',
          pec: s.pec ?? '',
          website: s.website ?? '',
        });
      } catch {
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const onChange =
    (field: string) =>
    (e: React.ChangeEvent<HTMLInputElement>): void => {
      setAgency((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      await api('/studio', { method: 'PATCH', body: JSON.stringify(agency) });
      toast.success('Dati agenzia aggiornati');
    } catch (err) {
      showError(err, 'Errore nel salvataggio');
    } finally {
      setSaving(false);
    }
  };

  return { agency, loading, saving, onChange, save };
}

export function useStaff(): UseStaffResult {
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (): Promise<void> => {
    try {
      setMembers(await api<StaffMember[]>('/studio/staff'));
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const invite = async (email: string, firstName: string, lastName: string): Promise<void> => {
    try {
      await api('/studio/staff', { method: 'POST', body: JSON.stringify({ email, firstName, lastName }) });
      toast.success('Invito inviato');
      await load();
    } catch (err) {
      showError(err, "Errore nell'invio dell'invito");
    }
  };

  const remove = async (id: string): Promise<void> => {
    try {
      await api(`/studio/staff/${id}`, { method: 'DELETE' });
      toast.success('Membro rimosso');
      await load();
    } catch (err) {
      showError(err, 'Errore nella rimozione');
    }
  };

  const resend = async (id: string): Promise<void> => {
    try {
      await api(`/studio/staff/${id}/resend-invite`, { method: 'POST' });
      toast.success('Invito reinviato');
    } catch (err) {
      showError(err, "Errore nel reinvio dell'invito");
    }
  };

  return { members, loading, invite, remove, resend };
}

interface SmtpConfigBackend {
  smtpHost?: string;
  smtpPort?: number;
  smtpUser?: string;
  senderEmail?: string;
  senderName?: string;
  useTls?: boolean;
  passwordSet?: boolean;
}

function fromBackend(d: SmtpConfigBackend): SmtpConfig {
  return {
    enabled: Boolean(d.smtpHost),
    host: d.smtpHost ?? '',
    port: d.smtpPort !== undefined ? String(d.smtpPort) : '',
    username: d.smtpUser ?? '',
    fromEmail: d.senderEmail ?? '',
    fromName: d.senderName ?? '',
    passwordSet: d.passwordSet,
    password: undefined,
  };
}

export function useSmtp(): UseSmtpResult {
  const [config, setConfig] = useState(emptySmtp);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async (): Promise<void> => {
      try {
        const data = await api<SmtpConfigBackend>('/studio/smtp');
        setConfig(fromBackend(data));
      } catch {
        /* not configured yet */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const onChange = (field: keyof SmtpConfig, value: string | boolean): void => {
    setConfig((prev) => ({ ...prev, [field]: value }));
  };

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      const { host, port, username, fromEmail, fromName, password } = config;
      const portNum = port ? parseInt(port, 10) : undefined;
      const body: Record<string, unknown> = {
        smtpHost: host || undefined,
        smtpPort: portNum,
        smtpUser: username || undefined,
        senderEmail: fromEmail || undefined,
        senderName: fromName || undefined,
        useTls: true,
      };
      if (password) {
        body.smtpPassword = password;
      }
      await api('/studio/smtp', { method: 'PATCH', body: JSON.stringify(body) });
      toast.success('Configurazione SMTP salvata');
      if (config.password) {
        setConfig((prev) => ({ ...prev, password: undefined, passwordSet: true }));
      }
    } catch (err) {
      showError(err, 'Errore nel salvataggio SMTP');
    } finally {
      setSaving(false);
    }
  };

  return { config, loading, saving, onChange, save };
}

export function useBranding(): UseBrandingResult {
  const [branding, setBranding] = useState(emptyBranding);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async (): Promise<void> => {
      try {
        const data = await api<StudioBrandingResponse>('/studio');
        setBranding({
          primaryColor: data.brandingConfig?.primaryColor ?? emptyBranding.primaryColor,
          secondaryColor: data.brandingConfig?.secondaryColor ?? emptyBranding.secondaryColor,
        });
      } catch {
        /* not configured yet */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const onChange = (field: keyof BrandingConfig, value: string): void => {
    setBranding((prev) => ({ ...prev, [field]: value }));
  };

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      await api('/studio', { method: 'PATCH', body: JSON.stringify({ brandingConfig: branding }) });
      toast.success('Branding aggiornato');
    } catch (err) {
      showError(err, 'Errore nel salvataggio del branding');
    } finally {
      setSaving(false);
    }
  };

  return { branding, loading, saving, onChange, save };
}
