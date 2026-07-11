'use client';

import { type ReactElement, useState } from 'react';
import { Shield, Download, Trash2, History, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';

interface Consent {
  key: string;
  label: string;
  description: string;
  required: boolean;
  enabled: boolean;
}

const initialConsents: Consent[] = [
  {
    key: 'privacy',
    label: 'Informativa Privacy',
    description: 'Trattamento dei dati personali',
    required: true,
    enabled: true,
  },
  {
    key: 'terms',
    label: 'Termini di Servizio',
    description: 'Condizioni generali di utilizzo',
    required: true,
    enabled: true,
  },
  {
    key: 'marketing',
    label: 'Comunicazioni Marketing',
    description: 'Newsletter e comunicazioni promozionali',
    required: false,
    enabled: false,
  },
  {
    key: 'cookies',
    label: 'Cookie Analitici',
    description: 'Cookie per analisi e miglioramento del servizio',
    required: false,
    enabled: true,
  },
];

const consentHistory = [
  { date: '15/03/2026 10:30', action: 'Accettato', detail: 'Informativa Privacy v2.1' },
  { date: '15/03/2026 10:30', action: 'Accettato', detail: 'Termini di Servizio v1.4' },
  { date: '01/02/2026 14:15', action: 'Revocato', detail: 'Comunicazioni Marketing' },
  { date: '10/01/2026 09:00', action: 'Accettato', detail: 'Cookie Analitici' },
  { date: '01/01/2026 12:00', action: 'Accettato', detail: 'Informativa Privacy v2.0' },
];

function ConsentsCard({ consents, onToggle }: { consents: Consent[]; onToggle: (key: string) => void }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-primary-100 flex items-center justify-center">
            <Shield className="h-5 w-5 text-primary-500" />
          </div>
          <div>
            <CardTitle>Consensi Attivi</CardTitle>
            <CardDescription>Gestisci i tuoi consensi al trattamento dati</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-5">
          {consents.map((c) => (
            <div key={c.key} className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium text-gray-800">{c.label}</p>
                  {c.required && <Badge variant="secondary">Obbligatorio</Badge>}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">{c.description}</p>
              </div>
              <Switch
                checked={c.enabled}
                onCheckedChange={(): void => {
                  onToggle(c.key);
                }}
                disabled={c.required}
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function DataActionsCard({ exported, onExport }: { exported: boolean; onExport: () => void }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>I tuoi Dati</CardTitle>
        <CardDescription>Esercita i tuoi diritti ai sensi del GDPR</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between py-3 border-b border-gray-100">
          <div>
            <p className="text-sm font-medium text-gray-800">Richiedi copia dati</p>
            <p className="text-xs text-gray-500">Scarica una copia di tutti i tuoi dati personali</p>
          </div>
          <Button variant="outline" size="sm" disabled={exported} onClick={onExport}>
            <Download className="h-4 w-4" />
            {exported ? 'Richiesta inviata' : 'Richiedi copia dati'}
          </Button>
        </div>
        <div className="flex items-center justify-between py-3">
          <div>
            <p className="text-sm font-medium text-gray-800">Elimina account</p>
            <p className="text-xs text-gray-500">Rimuovi permanentemente il tuo account e tutti i dati</p>
          </div>
          <Button variant="destructive" size="sm">
            <Trash2 className="h-4 w-4" />
            Elimina account
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ConsentHistoryCard(): ReactElement {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <History className="h-5 w-5 text-gray-500" />
          <div>
            <CardTitle>Storico Consensi</CardTitle>
            <CardDescription>Cronologia delle modifiche ai consensi</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {consentHistory.map((entry, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <div className="flex items-center gap-3">
                <Badge variant={entry.action === 'Accettato' ? 'success' : 'warning'}>{entry.action}</Badge>
                <span className="text-sm text-gray-700">{entry.detail}</span>
              </div>
              <span className="text-xs text-gray-400">{entry.date}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function PolicyLinks(): ReactElement {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-600">Consulta le nostre policy pubbliche</p>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Informativa Privacy
            </Button>
            <Button variant="outline" size="sm">
              <ExternalLink className="h-3.5 w-3.5" />
              Termini di Servizio
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function PrivacyCenter(): ReactElement {
  const [consents, setConsents] = useState(initialConsents);
  const [exportRequested, setExportRequested] = useState(false);

  const toggleConsent = (key: string): void => {
    setConsents((prev) => prev.map((c) => (c.key === key && !c.required ? { ...c, enabled: !c.enabled } : c)));
  };

  return (
    <div className="space-y-6">
      <ConsentsCard consents={consents} onToggle={toggleConsent} />
      <DataActionsCard
        exported={exportRequested}
        onExport={(): void => {
          setExportRequested(true);
        }}
      />
      <ConsentHistoryCard />
      <PolicyLinks />
    </div>
  );
}
