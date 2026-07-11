'use client';

import { type ReactElement } from 'react';
import { Calendar, Clock, Users, Play, ArrowRight, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const upcoming = [
  {
    date: '15 Aprile 2026',
    time: '15:00 - 16:30',
    title: 'Introduzione a Civico Zero Studio',
    desc: 'Scopri come configurare il tuo account, importare i dati e utilizzare la dashboard.',
    seats: 45,
    tag: 'Base',
  },
  {
    date: '22 Aprile 2026',
    time: '10:00 - 11:30',
    title: 'Contabilita Condominiale Digitale',
    desc: 'Gestione finanziaria: bilanci, riparti, rate e integrazione con sistemi di pagamento.',
    seats: 30,
    tag: 'Avanzato',
  },
  {
    date: '6 Maggio 2026',
    time: '14:00 - 15:00',
    title: 'Assemblee Online e Voto Elettronico',
    desc: 'Assemblee virtuali con voto certificato, gestione deleghe e verbalizzazione automatica.',
    seats: 60,
    tag: 'Intermedio',
  },
  {
    date: '20 Maggio 2026',
    time: '11:00 - 12:30',
    title: 'Superbonus e Incentivi Fiscali',
    desc: 'Guida pratica alla gestione documentale e contabile degli incentivi fiscali.',
    seats: 50,
    tag: 'Speciale',
  },
];

const past = [
  {
    date: '10 Marzo 2026',
    title: 'Gestione Ticket e Manutenzioni',
    desc: 'Sistema di ticketing, gestione fornitori e tracking interventi.',
    attendees: 78,
  },
  {
    date: '25 Febbraio 2026',
    title: 'Sicurezza dei Dati nel Condominio',
    desc: 'Protezione dati sensibili, conformita GDPR e gestione accessi.',
    attendees: 62,
  },
  {
    date: '12 Febbraio 2026',
    title: 'Comunicazione Efficace con i Condomini',
    desc: 'Notifiche, bacheca digitale e comunicazioni massive.',
    attendees: 91,
  },
  {
    date: '28 Gennaio 2026',
    title: 'Onboarding Rapido: da Zero a Operativi',
    desc: 'Migrazione dati, configurazione iniziale e prime operazioni.',
    attendees: 55,
  },
];

function UpcomingSection(): ReactElement {
  return (
    <section className="py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center">
            <Video className="h-5 w-5 text-primary-foreground" />
          </div>
          <h2 className="text-2xl font-bold">Prossimi Webinar</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {upcoming.map((w) => (
            <Card key={w.title} className="hover:shadow-md transition-shadow flex flex-col">
              <CardContent className="pt-6 flex flex-col flex-1">
                <div className="flex items-center justify-between mb-4">
                  <Badge>{w.tag}</Badge>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {w.seats} posti disponibili
                  </span>
                </div>
                <h3 className="text-lg font-semibold mb-2">{w.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4 flex-1">{w.desc}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground mb-5">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    {w.date}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4" />
                    {w.time}
                  </span>
                </div>
                <Button className="w-full gap-2">
                  Iscriviti <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

function PastSection(): ReactElement {
  return (
    <section className="py-16 bg-muted/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center">
            <Play className="h-5 w-5 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-bold">Webinar Passati</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {past.map((w) => (
            <Card key={w.title}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    {w.date}
                  </span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {w.attendees} partecipanti
                  </span>
                </div>
                <h3 className="text-lg font-semibold mb-2">{w.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-4">{w.desc}</p>
                <Button variant="outline" size="sm" className="gap-2">
                  <Play className="h-3.5 w-3.5" />
                  Guarda la registrazione
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function WebinarPage(): ReactElement {
  return (
    <div className="flex flex-col">
      <section className="bg-gradient-to-b from-primary/5 to-background py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Badge className="mb-4">Formazione</Badge>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Webinar Formativi</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Partecipa ai nostri webinar gratuiti per scoprire tutte le funzionalità di Civico Zero.
          </p>
        </div>
      </section>
      <UpcomingSection />
      <PastSection />
    </div>
  );
}
