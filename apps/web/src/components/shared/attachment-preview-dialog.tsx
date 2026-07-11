'use client';

import { type ReactElement, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { apiBlobUrl } from '@/lib/api-client';

export interface PreviewableAttachment {
  documentId: string;
  documentName: string;
  documentMime: string | null | undefined;
}

function PreviewBody({
  loading,
  blobUrl,
  attachment,
}: {
  loading: boolean;
  blobUrl: string | null;
  attachment: PreviewableAttachment;
}): ReactElement {
  if (loading) {
    return <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />;
  }
  if (!blobUrl) {
    return <p className="text-sm text-muted-foreground p-6">Anteprima non disponibile</p>;
  }
  const mime = attachment.documentMime ?? '';
  if (mime.startsWith('image/')) {
    return <img src={blobUrl} alt={attachment.documentName} className="max-w-full max-h-[70vh] object-contain" />;
  }
  if (mime === 'application/pdf') {
    return <iframe src={blobUrl} title={attachment.documentName} className="w-full h-[70vh] border-0" />;
  }
  return <p className="text-sm text-muted-foreground p-6">Anteprima non disponibile</p>;
}

function usePreviewBlob(attachment: PreviewableAttachment | null): { blobUrl: string | null; loading: boolean } {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!attachment) {
      return;
    }
    let revoked = false;
    let createdUrl: string | null = null;
    setLoading(true);
    apiBlobUrl(`/documents/${attachment.documentId}/download`)
      .then((url) => {
        if (revoked) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setBlobUrl(url);
      })
      .catch(() => {
        toast.error("Errore nel caricamento dell'anteprima");
      })
      .finally(() => {
        if (!revoked) {
          setLoading(false);
        }
      });
    return (): void => {
      revoked = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
      setBlobUrl(null);
    };
  }, [attachment]);

  return { blobUrl, loading };
}

export function AttachmentPreviewDialog({
  attachment,
  onClose,
}: {
  attachment: PreviewableAttachment | null;
  onClose: () => void;
}): ReactElement | null {
  const { blobUrl, loading } = usePreviewBlob(attachment);

  if (!attachment) {
    return null;
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-[95vw] sm:max-w-3xl lg:max-w-5xl max-h-[90vh] flex flex-col p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="truncate pr-8">{attachment.documentName}</DialogTitle>
        </DialogHeader>
        <div className="flex-1 min-h-0 overflow-auto bg-muted/30 rounded-md flex items-center justify-center">
          <PreviewBody loading={loading} blobUrl={blobUrl} attachment={attachment} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function isPreviewable(mime: string | null | undefined): boolean {
  if (!mime) {
    return false;
  }
  return mime.startsWith('image/') || mime === 'application/pdf';
}
