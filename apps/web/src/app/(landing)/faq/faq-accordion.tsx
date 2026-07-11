'use client';

import { type ReactElement, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface FaqAccordionProps {
  faqs: { q: string; a: string }[];
}

export default function FaqAccordion({ faqs }: FaqAccordionProps): ReactElement {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (i: number): void => {
    setOpenIndex(openIndex === i ? null : i);
  };

  return (
    <div className="flex flex-col">
      <FaqHero />
      <FaqList faqs={faqs} openIndex={openIndex} toggle={toggle} />
    </div>
  );
}

function FaqHero(): ReactElement {
  return (
    <section className="bg-gradient-to-b from-primary-50 to-white pt-32 pb-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <Badge variant="primary" className="mb-4">
          Supporto
        </Badge>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">Domande Frequenti</h1>
        <p className="text-lg text-gray-500">Trova risposte alle domande più comuni sulla piattaforma Civico Zero.</p>
      </div>
    </section>
  );
}

function FaqList({
  faqs,
  openIndex,
  toggle,
}: {
  faqs: { q: string; a: string }[];
  openIndex: number | null;
  toggle: (i: number) => void;
}): ReactElement {
  return (
    <section className="py-16 flex-1">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="space-y-3">
          {faqs.map((faq, i) => (
            <FaqItem key={i} faq={faq} index={i} isOpen={openIndex === i} toggle={toggle} />
          ))}
        </div>

        <div className="mt-16 text-center bg-gray-50 rounded-2xl p-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Non hai trovato la risposta?</h3>
          <p className="text-sm text-gray-500 mb-4">Contattaci direttamente, saremo felici di aiutarti.</p>
          <Link href="/contattaci">
            <button className="inline-flex items-center gap-2 bg-primary-500 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-primary-600 transition-colors">
              Contattaci
            </button>
          </Link>
        </div>
      </div>
    </section>
  );
}

function FaqItem({
  faq,
  index,
  isOpen,
  toggle,
}: {
  faq: { q: string; a: string };
  index: number;
  isOpen: boolean;
  toggle: (i: number) => void;
}): ReactElement {
  return (
    <div
      className={cn(
        'rounded-2xl border transition-all duration-200',
        isOpen ? 'border-primary-200 bg-primary-50/50 shadow-sm' : 'border-gray-200 bg-white hover:border-gray-300',
      )}
    >
      <button
        onClick={() => {
          toggle(index);
        }}
        className="flex items-center justify-between w-full text-left p-4 sm:p-5 gap-3 sm:gap-4"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={cn(
              'h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors',
              isOpen ? 'bg-primary-500 text-white' : 'bg-gray-100 text-gray-400',
            )}
          >
            <HelpCircle className="h-4 w-4" />
          </div>
          <span className="font-medium text-gray-900 break-words min-w-0">{faq.q}</span>
        </div>
        <ChevronDown
          className={cn(
            'h-5 w-5 text-gray-400 flex-shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180 text-primary-500',
          )}
        />
      </button>
      {isOpen && (
        <div className="px-4 sm:px-5 pb-5 pl-14 sm:pl-16">
          <p className="text-sm text-gray-600 leading-relaxed break-words">{faq.a}</p>
        </div>
      )}
    </div>
  );
}
