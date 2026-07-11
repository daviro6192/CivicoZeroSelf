import { type ReactElement } from 'react';
import { Mail, Phone, MapPin } from 'lucide-react';
import { fetchSiteSettings } from '@/lib/sanity';
import { Badge } from '@/components/ui/badge';
import { ContactInfoCards, SupportHoursCard } from './_components';
import { ContattaciFormSection } from './_form';

const iconClass = 'h-6 w-6 text-primary';

const defaultContactInfo = [
  {
    icon: <Mail className={iconClass} />,
    label: 'Email',
    value: 'info@civicozero.app',
    desc: 'Rispondiamo entro 24 ore lavorative',
  },
  {
    icon: <Phone className={iconClass} />,
    label: 'Telefono',
    value: '+39 02 1234 5678',
    desc: 'Lun - Ven, 9:00 - 18:00',
  },
  {
    icon: <MapPin className={iconClass} />,
    label: 'Sede',
    value: 'Via Monte Napoleone 8, Milano',
    desc: '20121 Milano (MI), Italia',
  },
];

export default async function ContattaciPage(): Promise<ReactElement> {
  const settings = await fetchSiteSettings().catch(() => null);

  const contactInfo = settings
    ? [
        {
          icon: <Mail className={iconClass} />,
          label: 'Email',
          value: settings.contactEmail ?? 'info@civicozero.app',
          desc: 'Rispondiamo entro 24 ore lavorative',
        },
        {
          icon: <Phone className={iconClass} />,
          label: 'Telefono',
          value: settings.contactPhone ?? '+39 02 1234 5678',
          desc: 'Lun - Ven, 9:00 - 18:00',
        },
        {
          icon: <MapPin className={iconClass} />,
          label: 'Sede',
          value: settings.contactAddress ?? 'Via Monte Napoleone 8, Milano',
          desc: settings.contactAddressDetail ?? '20121 Milano (MI), Italia',
        },
      ]
    : defaultContactInfo;

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="bg-gradient-to-b from-primary/5 to-background py-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Badge className="mb-4">Contatti</Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Contattaci</h1>
          <p className="text-lg text-muted-foreground">
            Hai domande o vuoi richiedere una demo? Compila il modulo e ti risponderemo al più presto.
          </p>
        </div>
      </section>

      {/* Content */}
      <section className="py-16 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
            <div className="lg:col-span-3">
              <ContattaciFormSection />
            </div>
            <div className="lg:col-span-2 space-y-5">
              <ContactInfoCards items={contactInfo} />
              <SupportHoursCard />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
