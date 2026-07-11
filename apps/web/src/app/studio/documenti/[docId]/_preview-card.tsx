'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { apiBlobUrl } from '@/lib/api-client';

interface DocumentPreviewCardProps {
  id: string;
  type: string;
}

function isPreviewable(type: string): boolean {
  return type.startsWith('image/') || type === 'application/pdf';
}

function usePreviewUrl(id: string, type: string): { url: string | null; loading: boolean } {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(isPreviewable(type));
  useEffect(() => {
    if (!isPreviewable(type)) {
      return;
    }
    let cancelled = false;
    let blobUrl: string | null = null;
    void apiBlobUrl(`/documents/${id}/download`)
      .then((u) => {
        if (cancelled) {
          URL.revokeObjectURL(u);
          return;
        }
        blobUrl = u;
        setUrl(u);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return (): void => {
      cancelled = true;
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, [id, type]);
  return { url, loading };
}

function PreviewBody({ url, type, loading }: { url: string | null; type: string; loading: boolean }): ReactElement {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!url) {
    return <p className="text-sm text-muted-foreground text-center py-12">Anteprima non disponibile</p>;
  }
  if (type.startsWith('image/')) {
    return <img src={url} alt="Anteprima documento" className="max-w-full rounded-lg border" />;
  }
  return <iframe src={url} title="Anteprima PDF" className="w-full h-[600px] rounded-lg border" />;
}

export function DocumentPreviewCard({ id, type }: DocumentPreviewCardProps): ReactElement | null {
  const { url, loading } = usePreviewUrl(id, type);
  if (!isPreviewable(type)) {
    return null;
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Anteprima</CardTitle>
      </CardHeader>
      <CardContent>
        <PreviewBody url={url} type={type} loading={loading} />
      </CardContent>
    </Card>
  );
}
