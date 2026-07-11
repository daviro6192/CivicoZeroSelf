import { type ReactElement } from 'react';
import { Mail, Paperclip, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { HtmlContent } from '@/components/shared/html-content';
import { CommunicationChat } from '@/components/shared/communication-chat';
import { useAuth } from '@/context/auth-context';

interface Communication {
  id: string;
  subject: string;
  body: string;
  sentDate?: string | null;
  createdAt: string;
  attachmentIds?: string[] | null;
}

interface CommunicationDetailProps {
  selected: Communication;
  onBack: () => void;
}

export function CommunicationDetail({ selected, onBack }: CommunicationDetailProps): ReactElement {
  const { user } = useAuth();
  return (
    <div className="space-y-6">
      <button onClick={onBack} className="text-sm text-primary hover:underline font-medium">
        &larr; Torna alle comunicazioni
      </button>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Mail className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold">{selected.subject}</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {new Date(selected.sentDate ?? selected.createdAt).toLocaleDateString('it-IT', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>
          <HtmlContent
            html={selected.body}
            className="text-sm text-muted-foreground leading-relaxed border-t pt-4 prose prose-sm max-w-none dark:prose-invert"
          />
          {(selected.attachmentIds ?? []).length > 0 && (
            <div className="mt-6 pt-4 border-t">
              <p className="text-xs font-semibold text-muted-foreground uppercase mb-3">
                Allegati ({(selected.attachmentIds ?? []).length})
              </p>
              <div className="space-y-2">
                {(selected.attachmentIds ?? []).map((aId) => (
                  <div key={aId} className="flex items-center gap-3 p-3 rounded-xl bg-muted">
                    <Paperclip className="h-4 w-4 text-muted-foreground shrink-0" />
                    <p className="text-sm font-medium truncate">{aId}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      {user && <CommunicationChat communicationId={selected.id} currentUserId={user.id} />}
    </div>
  );
}

interface CommunicationListItemProps {
  communication: Communication;
  onSelect: (id: string) => void;
}

export function CommunicationListItem({ communication: c, onSelect }: CommunicationListItemProps): ReactElement {
  return (
    <button
      onClick={() => {
        onSelect(c.id);
      }}
      className="w-full text-left flex items-center gap-3 p-4 rounded-2xl bg-card border hover:shadow-sm transition-shadow"
    >
      <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
        <Mail className="h-5 w-5 text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold truncate">{c.subject}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {new Date(c.sentDate ?? c.createdAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {(c.attachmentIds ?? []).length > 0 && (
          <div className="flex items-center gap-1 text-muted-foreground">
            <Paperclip className="h-3.5 w-3.5" />
            <span className="text-xs">{(c.attachmentIds ?? []).length}</span>
          </div>
        )}
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </div>
    </button>
  );
}
