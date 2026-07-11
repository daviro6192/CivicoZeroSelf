import { type ReactElement } from 'react';
import { Mail } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/shared/status-badge';

function fmt(a: number): string {
  return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(a);
}

interface DelinquencyInfoCardProps {
  condominoName: string;
  buildingName: string;
  totalOwed: number;
  monthsOverdue: number;
  lastPaymentDate: string | null;
  status: string;
}

export function DelinquencyInfoCard({
  condominoName,
  buildingName,
  totalOwed,
  monthsOverdue,
  lastPaymentDate,
  status,
}: DelinquencyInfoCardProps): ReactElement {
  return (
    <Card className="mb-8">
      <CardHeader>
        <CardTitle>Informazioni</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Condomino</span>
            <p className="text-sm font-medium mt-1">{condominoName}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Immobile</span>
            <p className="text-sm font-medium mt-1">{buildingName}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Importo Dovuto</span>
            <p className="text-sm font-mono font-semibold text-red-500 mt-1">{fmt(totalOwed)}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Mesi di Ritardo</span>
            <p className="text-sm font-medium mt-1">
              {monthsOverdue} {monthsOverdue === 1 ? 'mese' : 'mesi'}
            </p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Ultimo Pagamento</span>
            <p className="text-sm font-medium mt-1">{new Date(lastPaymentDate ?? '').toLocaleDateString('it-IT')}</p>
          </div>
          <div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Stato</span>
            <div className="mt-1">
              <StatusBadge status={{ critical: 'critico', delinquent: 'moroso' }[status] ?? 'in_scadenza'} />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface NotificationHistoryCardProps {
  notificationsSent: number;
}

export function NotificationHistoryCard({ notificationsSent }: NotificationHistoryCardProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cronologia Notifiche</CardTitle>
      </CardHeader>
      <CardContent>
        {notificationsSent === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Nessuna notifica inviata</p>
        ) : (
          <div className="relative pl-6">
            <div className="absolute left-[9px] top-2 bottom-2 w-0.5 bg-muted" />
            <div className="space-y-6">
              {Array.from({ length: notificationsSent }).map((_, i) => (
                <div key={i} className="relative flex items-start gap-4">
                  <div className="absolute -left-6 top-0.5 h-5 w-5 rounded-full bg-background border-2 border-primary/30 flex items-center justify-center">
                    <Mail className="h-3 w-3 text-primary" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium">Sollecito #{i + 1}</span>
                      <Badge variant="secondary">Email</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">Sollecito di pagamento inviato</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
