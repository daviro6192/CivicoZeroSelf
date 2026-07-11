'use client';

import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Download, Loader2, QrCode, RefreshCw, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/shared/page-header';
import { api } from '@/lib/api-client';
import { formatDateTime } from '@civicozero/shared/utils/date';

interface QrInfo {
  url: string;
  qrDataUrl: string;
  expiresAt: string;
  version: number;
}

interface BuildingMini {
  name: string;
}

function useBuildingName(buildingId: string): string {
  const [name, setName] = useState('');
  useEffect(() => {
    if (!buildingId) {
      return;
    }
    api<BuildingMini>(`/buildings/${buildingId}`)
      .then((b) => {
        setName(b.name);
      })
      .catch(() => {});
  }, [buildingId]);
  return name;
}

function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function QrAccessoPage(): ReactElement {
  const params = useParams<{ id: string }>();
  const buildingId = params.id;
  const buildingName = useBuildingName(buildingId);
  const [qr, setQr] = useState<QrInfo | null>(null);
  const [loading, setLoading] = useState(false);

  const generate = useCallback(async () => {
    setLoading(true);
    try {
      const result: QrInfo = await api(`/buildings/${buildingId}/access-qr`, { method: 'POST' });
      setQr(result);
      toast.success('QR generato');
    } catch {
      toast.error('Impossibile generare il QR');
    } finally {
      setLoading(false);
    }
  }, [buildingId]);

  const handleDownload = useCallback((): void => {
    if (!qr) {
      return;
    }
    downloadDataUrl(qr.qrDataUrl, `qr-accesso-condominio-v${String(qr.version)}.png`);
  }, [qr]);

  return (
    <div>
      <PageHeader
        title="QR accesso condominio"
        breadcrumbs={[
          { label: 'Immobili', href: '/studio/immobili' },
          { label: buildingName || 'Dettaglio', href: `/studio/immobili/${buildingId}` },
          { label: 'QR accesso' },
        ]}
      />
      <div className="max-w-3xl mx-auto space-y-6">
        <IntroCard buildingId={buildingId} />
        {qr ? (
          <QrPreviewCard
            qr={qr}
            buildingName={buildingName}
            onDownload={handleDownload}
            onRegenerate={generate}
            loading={loading}
          />
        ) : (
          <GenerateCard onGenerate={generate} loading={loading} />
        )}
      </div>
    </div>
  );
}

function IntroCard({ buildingId }: { buildingId: string }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Come funziona</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        <p>
          Stampa e affiggi il QR in bacheca. Ogni condomino può scansionarlo con il telefono per richiedere
          l&apos;accesso al pannello: i suoi dati arrivano qui per la tua approvazione, niente self-onboarding.
        </p>
        <p>
          Quando rigeneri il QR, quello vecchio smette di funzionare immediatamente. La scadenza standard è 30 giorni ma
          puoi rigenerarlo prima quando vuoi.
        </p>
        <Link
          href={`/studio/immobili/${buildingId}/richieste-accesso`}
          className="inline-flex items-center gap-1.5 text-primary text-sm font-medium hover:underline"
        >
          Vai alle richieste pendenti
          <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </CardContent>
    </Card>
  );
}

function GenerateCard({ onGenerate, loading }: { onGenerate: () => Promise<void>; loading: boolean }): ReactElement {
  return (
    <Card>
      <CardContent className="py-12 flex flex-col items-center text-center">
        <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
          <QrCode className="h-7 w-7 text-primary" aria-hidden />
        </div>
        <h3 className="text-lg font-semibold mb-1">Nessun QR generato</h3>
        <p className="text-sm text-muted-foreground mb-6 max-w-md">
          Genera il QR per permettere ai condomini di richiedere l&apos;accesso scansionandolo dal telefono.
        </p>
        <Button
          onClick={() => {
            void onGenerate();
          }}
          disabled={loading}
        >
          {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <QrCode className="h-4 w-4 mr-2" />}
          Genera QR
        </Button>
      </CardContent>
    </Card>
  );
}

function QrPreviewCard({
  qr,
  buildingName,
  onDownload,
  onRegenerate,
  loading,
}: {
  qr: QrInfo;
  buildingName: string;
  onDownload: () => void;
  onRegenerate: () => Promise<void>;
  loading: boolean;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>QR attivo{buildingName ? ` — ${buildingName}` : ''}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="flex justify-center">
            <img src={qr.qrDataUrl} alt="QR accesso condominio" className="w-64 h-64 border rounded-lg p-2 bg-white" />
          </div>
          <div className="space-y-3">
            {buildingName && <QrMetaRow label="Condominio" value={buildingName} />}
            <CopyLinkRow url={qr.url} />
            <QrMetaRow label="Versione" value={`#${String(qr.version)}`} />
            <QrMetaRow label="Scade" value={formatDateTime(qr.expiresAt)} />
            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button onClick={onDownload} className="w-full sm:w-auto">
                <Download className="h-4 w-4 mr-2" aria-hidden />
                Scarica PNG
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  void onRegenerate();
                }}
                disabled={loading}
                className="w-full sm:w-auto"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" aria-hidden />
                ) : (
                  <RefreshCw className="h-4 w-4 mr-2" aria-hidden />
                )}
                Rigenera
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function QrMetaRow({ label, value, mono }: { label: string; value: string; mono?: boolean }): ReactElement {
  return (
    <div>
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className={mono ? 'text-sm font-mono break-all' : 'text-sm'}>{value}</p>
    </div>
  );
}

function CopyLinkRow({ url }: { url: string }): ReactElement {
  const handleCopy = (): void => {
    void navigator.clipboard.writeText(url).then(() => {
      toast.success('Link copiato negli appunti');
    });
  };
  return (
    <div>
      <p className="text-xs text-muted-foreground uppercase tracking-wide">Link</p>
      <Button variant="outline" size="sm" onClick={handleCopy} className="mt-1">
        Copia link di accesso
      </Button>
    </div>
  );
}
