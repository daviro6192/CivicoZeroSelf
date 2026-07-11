const MAILPIT_BASE = 'http://localhost:41005/api/v1';

export interface MailpitMessage {
  ID: string;
  From: { Address: string; Name: string };
  To: Array<{ Address: string; Name: string }>;
  Subject: string;
  Snippet: string;
  Created: string;
}

export async function getAllEmails(): Promise<MailpitMessage[]> {
  const res = await fetch(`${MAILPIT_BASE}/messages?limit=100`);
  if (!res.ok) {
    throw new Error(`mailpit fetch failed: ${String(res.status)}`);
  }
  const body = (await res.json()) as { messages: MailpitMessage[] };
  return body.messages;
}

export async function getLatestEmailTo(email: string): Promise<MailpitMessage | null> {
  const all = await getAllEmails();
  return all.find((m) => m.To.some((t) => t.Address === email)) ?? null;
}

export async function getEmailBody(id: string): Promise<{ html: string; text: string }> {
  const res = await fetch(`${MAILPIT_BASE}/message/${id}`);
  const body = (await res.json()) as { HTML: string; Text: string };
  return { html: body.HTML, text: body.Text };
}

export async function clearMailbox(): Promise<void> {
  await fetch(`${MAILPIT_BASE}/messages`, { method: 'DELETE' });
}

export async function waitForEmailTo(email: string, timeoutMs = 10_000): Promise<MailpitMessage> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const msg = await getLatestEmailTo(email);
    if (msg) {
      return msg;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`timeout waiting for email to ${email}`);
}
