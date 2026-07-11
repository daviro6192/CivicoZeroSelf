import { getAccessToken } from '@/lib/api-client';

export interface CommunicationPayload {
  subject: string;
  body: string;
  buildingId: string;
  recipientIds: string[];
  attachmentIds?: string[];
}

async function uploadAttachment(file: File, buildingId: string): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('name', file.name.replace(/\.[^.]+$/, ''));
  formData.append('category', 'altro');
  formData.append('buildingId', buildingId);
  const token = getAccessToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const res = await fetch('/api/v1/documents', { method: 'POST', headers, body: formData });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? "Errore durante il caricamento dell'allegato");
  }
  const created = (await res.json()) as { id: string };
  return created.id;
}

export async function buildPayloadWithAttachments(
  basePayload: CommunicationPayload,
  attachments: File[],
): Promise<CommunicationPayload> {
  if (attachments.length === 0) {
    return basePayload;
  }
  if (!basePayload.buildingId) {
    throw new Error('Seleziona un immobile per allegare file');
  }
  const ids: string[] = [];
  for (const file of attachments) {
    const id = await uploadAttachment(file, basePayload.buildingId);
    ids.push(id);
  }
  return { ...basePayload, attachmentIds: ids };
}
