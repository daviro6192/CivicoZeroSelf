import { type ReactElement } from 'react';
import { Building2, MapPin, Layers, User, Phone, Mail, CreditCard, Bell } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { UNIT_TYPE_LABELS, labelFor } from '@/lib/enum-labels';

interface BuildingInfoProps {
  address: string;
  floors: number;
  unitsCount: number;
  iban?: string;
}

export function BuildingInfoCard({ address, floors, unitsCount, iban }: BuildingInfoProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <Building2 className="h-5 w-5 text-primary" />
          Informazioni Edificio
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <MapPin className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">Indirizzo</p>
            <p className="font-medium">{address}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Layers className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">Piani</p>
            <p className="font-medium">{floors}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Building2 className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">Unità</p>
            <p className="font-medium">{unitsCount}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <CreditCard className="h-5 w-5 text-muted-foreground flex-shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">IBAN</p>
            <p className="font-mono font-medium text-sm break-all">{iban ?? '-'}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface AdminCardProps {
  name: string;
  phone?: string;
  email?: string;
}

export function AdminCard({ name, phone, email }: AdminCardProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <User className="h-5 w-5 text-primary" />
          Amministratore
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-3">
          <User className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">Studio</p>
            <p className="font-medium">{name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Phone className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">Telefono</p>
            <p className="font-medium">{phone ?? '-'}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Mail className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm text-muted-foreground">Email</p>
            <p className="font-medium">{email ?? '-'}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface UnitCardProps {
  floor: number;
  number: string;
  type: string;
  sqm: number;
  millesimi: number;
}

export function UnitCard({ floor, number, type, sqm, millesimi }: UnitCardProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl">La Mia Unità</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
          <div>
            <p className="text-sm text-muted-foreground">Piano</p>
            <p className="text-xl font-semibold">{floor}&deg;</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Interno</p>
            <p className="text-xl font-semibold">{number}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Tipologia</p>
            <Badge className="mt-1">{labelFor(UNIT_TYPE_LABELS, type)}</Badge>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Superficie</p>
            <p className="text-xl font-semibold">{sqm} m&sup2;</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Millesimi</p>
            <p className="text-xl font-semibold">{millesimi}/1000</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface Notification {
  id: string;
  title: string;
  body: string;
  date: string;
  read: boolean;
}

export function NotificationsCard({ notifications }: { notifications: Notification[] }): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl flex items-center gap-2">
          <Bell className="h-5 w-5 text-primary" />
          Notifiche Recenti
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {notifications.map((notif) => (
          <div key={notif.id} className="flex items-start gap-3 py-2">
            <div
              className={`h-2.5 w-2.5 rounded-full mt-2 shrink-0 ${notif.read ? 'bg-muted-foreground/30' : 'bg-primary'}`}
            />
            <div>
              <p className="font-medium">{notif.title}</p>
              <p className="text-sm text-muted-foreground">{notif.body}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {new Date(notif.date).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
