'use client';

import { type ReactElement, useState, useEffect } from 'react';
import Link from 'next/link';
import { Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ReconsentModal(): ReactElement {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const lastAccepted = localStorage.getItem('policy-version-accepted');
    const currentVersion = '2026-03-01';
    if (lastAccepted !== currentVersion) {
      setVisible(true);
    }
  }, []);

  function handleAccept(): void {
    localStorage.setItem('policy-version-accepted', '2026-03-01');
    setVisible(false);
  }

  if (!visible) {
    return <></>;
  }

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-8 animate-modal-enter">
        <div className="flex justify-center mb-6">
          <div className="h-14 w-14 rounded-2xl bg-primary-100 flex items-center justify-center">
            <Shield className="h-7 w-7 text-primary-400" />
          </div>
        </div>

        <h2 className="text-xl font-bold text-gray-800 text-center mb-2">Aggiornamento Policy</h2>

        <p className="text-sm text-gray-500 text-center mb-6 leading-relaxed">
          Abbiamo aggiornato la nostra informativa sulla privacy e i termini di servizio. Per continuare a utilizzare
          Civico Zero, ti chiediamo di prendere visione e accettare le nuove condizioni.
        </p>

        <div className="space-y-2 mb-6">
          <Link
            href="/privacy"
            target="_blank"
            className="block text-sm text-primary-500 hover:text-primary-600 hover:underline"
          >
            Leggi la nuova Informativa Privacy →
          </Link>
          <Link
            href="/termini"
            target="_blank"
            className="block text-sm text-primary-500 hover:text-primary-600 hover:underline"
          >
            Leggi i nuovi Termini di Servizio →
          </Link>
        </div>

        <Button className="w-full" onClick={handleAccept}>
          Accetta e continua
        </Button>

        <p className="text-[11px] text-gray-400 text-center mt-4 leading-relaxed">
          Accettando, confermi di aver letto e compreso le condizioni aggiornate. Il mancato consenso impedisce
          l&apos;accesso alla piattaforma.
        </p>
      </div>
    </div>
  );
}
