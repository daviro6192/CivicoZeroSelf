import { type ReactElement, useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { api } from '@/lib/api-client';
import { TextField } from '@/components/ui/text-field';
import { FormField } from '@/components/ui/form-field';
import {
  Save,
  Building2,
  Mail,
  Users,
  Plus,
  Trash2,
  Send,
  Eye,
  EyeOff,
  FileText,
  Shield,
  Crown,
  Loader2,
  Download,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { DataList, type DataListColumn } from '@/components/shared/data-list';
import { PlanGate } from '@/components/shared/plan-gate';
export { EmailQueueTab } from './_email-queue-tab';
import {
  CF_PATTERN,
  COMPANY_NAME_MAX,
  COMPANY_NAME_MIN,
  NAME_MAX,
  NAME_MIN,
  PHONE_PATTERN,
  PIVA_PATTERN,
} from '@/lib/validators';

const AVATAR_COLORS = ['bg-primary-400', 'bg-accent-400', 'bg-success-500', 'bg-info-500', 'bg-warning-500'];
function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}
function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length] ?? 'bg-primary-400';
}

export interface Agency {
  name: string;
  piva: string;
  codiceFiscale: string;
  address: string;
  phone: string;
  email: string;
  pec: string;
  website: string;
}

export function AgencyTab({
  agency,
  onChange,
  onSave,
  saving,
}: {
  agency: Agency;
  onChange: (f: string) => (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave?: () => void;
  saving?: boolean;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary-100 flex items-center justify-center">
            <Building2 className="h-5 w-5 text-primary-500" />
          </div>
          <div>
            <CardTitle>Dati Agenzia</CardTitle>
            <CardDescription>Informazioni dello studio di amministrazione</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="Ragione Sociale"
            type="text"
            value={agency.name}
            maxLength={COMPANY_NAME_MAX}
            minLength={COMPANY_NAME_MIN}
            onChange={onChange('name')}
          />
          <TextField label="P.IVA" type="text" value={agency.piva} pattern={PIVA_PATTERN} onChange={onChange('piva')} />
          <TextField
            label="Codice Fiscale"
            type="text"
            value={agency.codiceFiscale}
            pattern={CF_PATTERN}
            onChange={onChange('codiceFiscale')}
          />
          <TextField label="Indirizzo" type="text" value={agency.address} onChange={onChange('address')} />
          <TextField
            label="Telefono"
            type="tel"
            value={agency.phone}
            pattern={PHONE_PATTERN}
            onChange={onChange('phone')}
          />
          <TextField label="Email" type="email" value={agency.email} onChange={onChange('email')} />
          <TextField label="PEC" type="email" value={agency.pec} onChange={onChange('pec')} />
          <TextField label="Sito Web" type="text" value={agency.website} onChange={onChange('website')} />
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={onSave} disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? 'Salvataggio...' : 'Salva'}
        </Button>
      </CardFooter>
    </Card>
  );
}

export interface StaffMember {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  isActive: boolean;
}

interface StaffTabProps {
  members: StaffMember[];
  loading?: boolean;
  onInvite?: (email: string, firstName: string, lastName: string) => Promise<void>;
  onRemove?: (id: string) => Promise<void>;
  onResendInvite?: (id: string) => Promise<void>;
}

export function StaffTab({ members, loading, onInvite, onRemove, onResendInvite }: StaffTabProps): ReactElement {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteFirstName, setInviteFirstName] = useState('');
  const [inviteLastName, setInviteLastName] = useState('');
  const [inviting, setInviting] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);

  const handleInvite = async (): Promise<void> => {
    if (!onInvite || !inviteEmail) {
      return;
    }
    setInviting(true);
    try {
      await onInvite(inviteEmail, inviteFirstName, inviteLastName);
      setInviteEmail('');
      setInviteFirstName('');
      setInviteLastName('');
    } finally {
      setInviting(false);
    }
  };

  const handleRemove = async (id: string): Promise<void> => {
    if (!onRemove) {
      return;
    }
    setRemovingId(id);
    try {
      await onRemove(id);
    } finally {
      setRemovingId(null);
    }
  };

  const handleResend = async (id: string): Promise<void> => {
    if (!onResendInvite) {
      return;
    }
    setResendingId(id);
    try {
      await onResendInvite(id);
    } finally {
      setResendingId(null);
    }
  };

  return (
    <PlanGate feature="la gestione staff">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary-100 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary-500" />
              </div>
              <div>
                <CardTitle>Membri dello Staff</CardTitle>
                <CardDescription>{members.length} collaboratori</CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
            <TextField
              label="Nome"
              type="text"
              value={inviteFirstName}
              placeholder="Nome"
              maxLength={NAME_MAX}
              minLength={NAME_MIN}
              onChange={(e) => {
                setInviteFirstName(e.target.value);
              }}
            />
            <TextField
              label="Cognome"
              type="text"
              value={inviteLastName}
              placeholder="Cognome"
              maxLength={NAME_MAX}
              minLength={NAME_MIN}
              onChange={(e) => {
                setInviteLastName(e.target.value);
              }}
            />
            <TextField
              label="Email"
              type="email"
              value={inviteEmail}
              placeholder="email@esempio.it"
              onChange={(e) => {
                setInviteEmail(e.target.value);
              }}
            />
            <Button
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => {
                void handleInvite();
              }}
              disabled={inviting || !inviteEmail}
            >
              <Plus className="h-4 w-4" />
              {inviting ? 'Invio...' : 'Invita'}
            </Button>
          </div>
        </CardContent>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <>
              <div className="md:hidden space-y-2 px-4 pb-4">
                {members.map((m) => {
                  const fn = `${m.firstName} ${m.lastName}`;
                  return (
                    <div key={m.id} className="border rounded-xl p-3 flex items-start gap-3">
                      <div
                        className={`h-9 w-9 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0 ${getAvatarColor(fn)}`}
                      >
                        {getInitials(fn)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-800 truncate">{fn}</p>
                        <p className="text-xs text-gray-500 truncate">{m.email}</p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          <Badge variant="primary">{m.role === 'admin' ? 'Admin' : 'Staff'}</Badge>
                          <Badge variant={m.isActive ? 'success' : 'warning'}>
                            {m.isActive ? 'Attivo' : 'In attesa'}
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={resendingId === m.id}
                          onClick={() => {
                            void handleResend(m.id);
                          }}
                        >
                          <Send className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={removingId === m.id}
                          onClick={() => {
                            void handleRemove(m.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive-500" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <Table className="hidden md:table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Ruolo</TableHead>
                    <TableHead>Stato</TableHead>
                    <TableHead className="w-24">Azioni</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((m) => {
                    const fn = `${m.firstName} ${m.lastName}`;
                    return (
                      <TableRow key={m.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div
                              className={`h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-semibold ${getAvatarColor(fn)}`}
                            >
                              {getInitials(fn)}
                            </div>
                            <span className="font-medium text-gray-800">{fn}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-gray-500">{m.email}</TableCell>
                        <TableCell>
                          <Badge variant="primary">{m.role === 'admin' ? 'Admin' : 'Staff'}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={m.isActive ? 'success' : 'warning'}>
                            {m.isActive ? 'Attivo' : 'In attesa'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={resendingId === m.id}
                              onClick={() => {
                                void handleResend(m.id);
                              }}
                            >
                              <Send className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              disabled={removingId === m.id}
                              onClick={() => {
                                void handleRemove(m.id);
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-destructive-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>
    </PlanGate>
  );
}

export interface SmtpConfig {
  enabled: boolean;
  host: string;
  port: string;
  username: string;
  password?: string;
  passwordSet?: boolean;
  fromEmail: string;
  fromName: string;
}

interface SmtpTabProps {
  config: SmtpConfig;
  onChange: (field: keyof SmtpConfig, value: string | boolean) => void;
  onSave?: () => void;
  saving?: boolean;
  loading?: boolean;
}

export function SmtpTab({ config, onChange, onSave, saving, loading }: SmtpTabProps): ReactElement {
  const [showPw, setShowPw] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <PlanGate feature="lo SMTP personalizzato" module="moduleSmtpCustom">
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 w-full">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="h-10 w-10 rounded-xl bg-primary-100 flex items-center justify-center shrink-0">
                <Mail className="h-5 w-5 text-primary-500" />
              </div>
              <div className="min-w-0">
                <CardTitle className="break-words">Configurazione SMTP</CardTitle>
                <CardDescription className="break-words">Server email personalizzato</CardDescription>
              </div>
            </div>
            <Switch
              className="shrink-0 self-start"
              checked={config.enabled}
              onCheckedChange={(v) => {
                onChange('enabled', v);
              }}
            />
          </div>
        </CardHeader>
        {config.enabled && (
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextField
                label="Host SMTP"
                type="text"
                value={config.host}
                placeholder="smtp.example.com"
                onChange={(e) => {
                  onChange('host', e.target.value);
                }}
              />
              <TextField
                label="Porta"
                type="text"
                value={config.port}
                placeholder="587"
                onChange={(e) => {
                  onChange('port', e.target.value);
                }}
              />
              <TextField
                label="Username"
                type="text"
                value={config.username}
                placeholder="user@example.com"
                onChange={(e) => {
                  onChange('username', e.target.value);
                }}
              />
              <div>
                <Label>Password</Label>
                <div className="relative">
                  <Input
                    type={showPw ? 'text' : 'password'}
                    placeholder={config.passwordSet ? '••••••••' : 'Inserisci password'}
                    value={config.password ?? ''}
                    onChange={(e) => {
                      onChange('password', e.target.value);
                    }}
                  />
                  <button
                    type="button"
                    className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-400"
                    onClick={() => {
                      setShowPw(!showPw);
                    }}
                  >
                    {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
              <TextField
                label="Email Mittente"
                type="text"
                value={config.fromEmail}
                placeholder="noreply@studiobianchi.it"
                onChange={(e) => {
                  onChange('fromEmail', e.target.value);
                }}
              />
              <TextField
                label="Nome Mittente"
                type="text"
                value={config.fromName}
                placeholder="Studio Bianchi"
                onChange={(e) => {
                  onChange('fromName', e.target.value);
                }}
              />
            </div>
          </CardContent>
        )}
        {config.enabled && (
          <CardFooter>
            <Button onClick={onSave} disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Salvataggio...' : 'Salva Configurazione'}
            </Button>
          </CardFooter>
        )}
      </Card>
    </PlanGate>
  );
}

export interface BrandingConfig {
  primaryColor: string;
  secondaryColor: string;
}

interface BrandingTabProps {
  branding: BrandingConfig;
  onChange: (field: keyof BrandingConfig, value: string) => void;
  onSave?: () => void;
  saving?: boolean;
  loading?: boolean;
}

export function BrandingTab({ branding, onChange, onSave, saving, loading }: BrandingTabProps): ReactElement {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <PlanGate feature="il branding personalizzato">
      <Card>
        <CardHeader>
          <CardTitle>Branding</CardTitle>
          <CardDescription>Personalizza l&apos;aspetto del tuo studio</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <FormField label="Logo">
            <div className="mt-2 h-24 w-24 rounded-xl bg-gray-100 flex items-center justify-center border-2 border-dashed border-gray-200">
              <span className="text-xs text-gray-400">Logo</span>
            </div>
          </FormField>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <TextField
              label="Colore Primario"
              type="text"
              value={branding.primaryColor}
              onChange={(e) => {
                onChange('primaryColor', e.target.value);
              }}
              inputClassName="h-10"
            />
            <TextField
              label="Colore Secondario"
              type="text"
              value={branding.secondaryColor}
              onChange={(e) => {
                onChange('secondaryColor', e.target.value);
              }}
              inputClassName="h-10"
            />
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={onSave} disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Salvataggio...' : 'Salva Branding'}
          </Button>
        </CardFooter>
      </Card>
    </PlanGate>
  );
}

const legalDocs = [
  {
    id: 'privacy',
    name: 'Informativa Privacy',
    desc: 'Policy mostrata ai condomini in fase di registrazione',
    status: 'Pubblicata',
    lastEdit: '01/02/2026',
  },
  {
    id: 'terms',
    name: 'Termini di Servizio',
    desc: 'Condizioni generali di utilizzo del portale',
    status: 'Pubblicata',
    lastEdit: '01/02/2026',
  },
  {
    id: 'cookie',
    name: 'Cookie Policy',
    desc: "Informativa sull'utilizzo dei cookie",
    status: 'Bozza',
    lastEdit: '15/01/2026',
  },
  {
    id: 'gdpr',
    name: 'Registro Trattamenti',
    desc: 'Registro dei trattamenti dati personali (GDPR Art. 30)',
    status: 'Bozza',
    lastEdit: '10/01/2026',
  },
];

export function LegalTab(): ReactElement {
  return (
    <div className="space-y-4">
      <Card className="bg-gray-50 border-gray-200 p-4">
        <div className="flex items-start gap-3">
          <Shield className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-gray-600 leading-relaxed">
            I documenti legali sono necessari per la compliance GDPR. L&apos;informativa privacy e i termini vengono
            mostrati ai condomini durante l&apos;attivazione dell&apos;account.
          </p>
        </div>
      </Card>
      {legalDocs.map((doc) => (
        <Card key={doc.id}>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-4 min-w-0 flex-1">
                <div className="h-10 w-10 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                  <FileText className="h-5 w-5 text-gray-500" />
                </div>
                <div className="min-w-0">
                  <Badge variant={doc.status === 'Pubblicata' ? 'success' : 'warning'} className="mb-1 sm:hidden">
                    {doc.status}
                  </Badge>
                  <div className="hidden sm:flex items-center gap-2 mb-0.5">
                    <p className="text-sm font-semibold text-gray-800 break-words">{doc.name}</p>
                    <Badge variant={doc.status === 'Pubblicata' ? 'success' : 'warning'}>{doc.status}</Badge>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 sm:hidden break-words">{doc.name}</p>
                  <p className="text-xs text-gray-500 break-words">{doc.desc}</p>
                </div>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className="text-xs text-gray-400">{doc.lastEdit}</span>
                <Button variant="outline" size="sm">
                  Modifica
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

interface BillingSubscription {
  planName: string;
  status: string;
  currentPeriodEnd: string;
}

interface BillingPayment {
  id: string;
  amount: number;
  currency: string;
  status: string;
  paidAt?: string;
  stripeInvoiceId?: string;
  createdAt: string;
}

function fmtPaymentDate(p: BillingPayment): string {
  return new Date(p.paidAt ?? p.createdAt).toLocaleDateString('it-IT');
}

function fmtPaymentAmount(p: BillingPayment): string {
  return `${p.currency.toUpperCase()} ${(p.amount / 100).toLocaleString('it-IT', { minimumFractionDigits: 2 })}`;
}

async function openInvoice(paymentId: string): Promise<void> {
  try {
    const { url } = await api<{ url: string }>(`/billing/payments/${paymentId}/invoice-url`);
    window.open(url, '_blank', 'noopener,noreferrer');
  } catch {
    toast.error('Fattura non disponibile');
  }
}

function PaymentDownloadButton({ payment }: { payment: BillingPayment }): ReactElement {
  if (!payment.stripeInvoiceId) {
    return <span className="text-xs text-gray-400">—</span>;
  }
  return (
    <Button variant="ghost" size="sm" onClick={() => void openInvoice(payment.id)} aria-label="Scarica fattura">
      <Download className="h-4 w-4" />
    </Button>
  );
}

const PAYMENT_COLUMNS: DataListColumn<BillingPayment>[] = [
  { header: 'Data', cell: (p) => <span className="text-gray-500">{fmtPaymentDate(p)}</span> },
  {
    header: 'Importo',
    headerClassName: 'text-right',
    className: 'text-right font-mono',
    cell: (p) => fmtPaymentAmount(p),
  },
  {
    header: 'Stato',
    cell: (p) => (
      <Badge variant={p.status === 'paid' ? 'success' : 'secondary'}>{p.status === 'paid' ? 'Pagata' : p.status}</Badge>
    ),
  },
  { header: 'Fattura', cell: (p) => <PaymentDownloadButton payment={p} /> },
];

function renderPaymentMobile(p: BillingPayment): ReactElement {
  return (
    <>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <Badge variant={p.status === 'paid' ? 'success' : 'secondary'}>
          {p.status === 'paid' ? 'Pagata' : p.status}
        </Badge>
        <PaymentDownloadButton payment={p} />
      </div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-gray-500">{fmtPaymentDate(p)}</p>
        <p className="text-sm font-mono font-medium whitespace-nowrap">{fmtPaymentAmount(p)}</p>
      </div>
    </>
  );
}

function fmtRenewDate(iso?: string): string {
  return iso ? new Date(iso).toLocaleDateString('it-IT') : '';
}

export function BillingTab(): ReactElement {
  const [subscription, setSubscription] = useState<BillingSubscription | null>(null);
  const [payments, setPayments] = useState<BillingPayment[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback((): void => {
    void Promise.all([
      api<BillingSubscription>('/billing/subscription', { silent: true }).catch(() => null),
      api<{ data: BillingPayment[] }>('/billing/payments?limit=50', { silent: true }).catch(() => ({
        data: [] as BillingPayment[],
      })),
    ])
      .then(([sub, pays]) => {
        setSubscription(sub);
        setPayments(pays.data);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    );
  }

  const planName = subscription?.planName ?? 'Nessun piano attivo';
  const renewDate = fmtRenewDate(subscription?.currentPeriodEnd);

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h3 className="text-lg font-bold text-gray-800 capitalize">{planName}</h3>
                {subscription && (
                  <Badge variant={subscription.status === 'active' ? 'pro' : 'secondary'}>
                    {subscription.status === 'active' ? 'Attivo' : subscription.status}
                  </Badge>
                )}
              </div>
              {renewDate && <p className="text-sm text-gray-500">Prossimo rinnovo: {renewDate}</p>}
            </div>
            <Crown className="h-10 w-10 text-accent-300" />
          </div>
        </CardContent>
      </Card>
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
        <Button variant="outline" className="w-full sm:w-auto" asChild>
          <Link href="/studio/abbonamento">Gestisci Abbonamento</Link>
        </Button>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Storico Fatture</CardTitle>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="text-sm text-gray-500">Nessuna fattura disponibile.</p>
          ) : (
            <DataList
              data={payments}
              columns={PAYMENT_COLUMNS}
              rowKey={(p) => p.id}
              renderMobile={renderPaymentMobile}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export { TemplateEmailTab } from './_template-email-tab';
