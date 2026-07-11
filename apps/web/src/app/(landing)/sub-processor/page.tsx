import type { ReactElement } from 'react';
import { Server } from 'lucide-react';
import { fetchSubProcessors, type CmsSubProcessor } from '@/lib/sanity';

const defaultProcessors: CmsSubProcessor[] = [
  {
    name: 'Vercel',
    service: 'Hosting e CDN',
    location: 'USA (EU data region)',
    dataProcessed: 'Codice applicativo, asset statici',
    website: 'vercel.com',
    order: 0,
  },
  {
    name: 'Neon',
    service: 'Database PostgreSQL',
    location: 'EU (Francoforte)',
    dataProcessed: 'Tutti i dati applicativi (cifrati)',
    website: 'neon.tech',
    order: 1,
  },
  {
    name: 'Resend',
    service: 'Email Transazionale',
    location: 'USA',
    dataProcessed: 'Indirizzi email, contenuto email',
    website: 'resend.com',
    order: 2,
  },
  {
    name: 'OpenAI',
    service: 'Elaborazione AI',
    location: 'USA',
    dataProcessed: 'Testo documenti (no dati personali)',
    website: 'openai.com',
    order: 3,
  },
  {
    name: 'Stripe',
    service: 'Pagamenti',
    location: 'EU / USA',
    dataProcessed: 'Dati fatturazione, carte di credito',
    website: 'stripe.com',
    order: 4,
  },
];

interface Processor {
  name: string;
  service: string;
  location: string;
  data: string;
  url: string;
}

function ProcessorCard({ p }: { p: Processor }): ReactElement {
  return (
    <div className="p-5 rounded-2xl border border-gray-200 bg-white hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="text-lg font-bold text-gray-900">{p.name}</h3>
          <p className="text-sm text-gray-500">{p.service}</p>
        </div>
        <span className="text-xs font-medium text-primary-500 bg-primary-50 px-3 py-1 rounded-full">{p.location}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div>
          <span className="text-xs text-gray-400 uppercase tracking-wider">Dati trattati</span>
          <p className="text-gray-600 mt-0.5">{p.data}</p>
        </div>
        <div>
          <span className="text-xs text-gray-400 uppercase tracking-wider">Sito</span>
          <p className="text-gray-600 mt-0.5">{p.url}</p>
        </div>
      </div>
    </div>
  );
}

export default async function SubProcessorPage(): Promise<ReactElement> {
  const cmsProcessors = await fetchSubProcessors().catch(() => null);
  const source = cmsProcessors?.length ? cmsProcessors : defaultProcessors;
  const processors: Processor[] = source.map((p) => ({
    name: p.name,
    service: p.service,
    location: p.location,
    data: p.dataProcessed,
    url: p.website,
  }));

  return (
    <div className="flex flex-col">
      <section className="bg-gradient-to-b from-primary-50 to-white pt-32 pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-primary-100 mb-6">
            <Server className="h-7 w-7 text-primary-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Sub-processor</h1>
          <p className="text-lg text-gray-500">Elenco dei fornitori terzi che trattano dati per conto di Civico Zero</p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 p-5 rounded-2xl bg-primary-50 border border-primary-100">
            <p className="text-sm text-primary-700 leading-relaxed">
              Ai sensi dell&apos;Art. 28 del GDPR, Civico Zero si avvale dei seguenti sub-responsabili del trattamento.
            </p>
          </div>

          <div className="space-y-4">
            {processors.map((p) => (
              <ProcessorCard key={p.name} p={p} />
            ))}
          </div>

          <div className="border-t border-gray-200 pt-8 mt-10">
            <p className="text-sm text-gray-400">
              Ultimo aggiornamento: Marzo 2026. Modifiche comunicate con almeno 30 giorni di preavviso.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
