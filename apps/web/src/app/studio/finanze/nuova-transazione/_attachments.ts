import { getAccessToken } from '@/lib/api-client';

async function uploadOne(file: File, buildingId: string): Promise<string> {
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

export async function uploadTransactionAttachments(files: File[], buildingId: string): Promise<string[]> {
  if (files.length === 0) {
    return [];
  }
  if (!buildingId) {
    throw new Error('Seleziona un immobile per allegare file');
  }
  const ids: string[] = [];
  for (const file of files) {
    ids.push(await uploadOne(file, buildingId));
  }
  return ids;
}
