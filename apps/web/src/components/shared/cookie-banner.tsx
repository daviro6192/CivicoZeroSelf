'use client';

import { type ReactElement, useState, useEffect } from 'react';

import { Cookie } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const STORAGE_KEY = 'cookie-consent';

function BannerContent({
  onAccept,
  onReject,
  onCustomize,
}: {
  onAccept: () => void;
  onReject: () => void;
  onCustomize: () => void;
}): ReactElement {
  return (
    <div className="fixed bottom-4 left-4 right-4 z-[100] flex justify-center pointer-events-none">
      <Card className="max-w-xl w-full rounded-2xl shadow-2xl pointer-events-auto bg-white border border-gray-200">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="h-10 w-10 rounded-xl bg-primary-100 flex items-center justify-center shrink-0">
              <Cookie className="h-5 w-5 text-primary-500" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-gray-800 mb-1">Utilizziamo i cookie</h3>
              <p className="text-sm text-gray-500 mb-4">
                Questo sito utilizza cookie tecnici necessari al funzionamento e cookie di profilazione per migliorare
                la tua esperienza. Puoi scegliere quali accettare.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={onReject} className="text-gray-700 border-gray-300">
                  Rifiuta non essenziali
                </Button>
                <Button variant="outline" size="sm" onClick={onCustomize} className="text-gray-700 border-gray-300">
                  Personalizza
                </Button>
                <Button size="sm" onClick={onAccept} className="bg-primary-500 hover:bg-primary-600 text-white">
                  Accetta tutti
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

type ConsentValue = 'accepted' | 'rejected' | 'custom';

export function CookieBanner(): ReactElement | null {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      setVisible(true);
    }
  }, []);

  function handleAccept(): void {
    localStorage.setItem(STORAGE_KEY, 'accepted' satisfies ConsentValue);
    setVisible(false);
  }

  function handleReject(): void {
    localStorage.setItem(STORAGE_KEY, 'rejected' satisfies ConsentValue);
    setVisible(false);
  }

  function handleCustomize(): void {
    localStorage.setItem(STORAGE_KEY, 'custom' satisfies ConsentValue);
    setVisible(false);
  }

  if (!visible) {
    return null;
  }

  return <BannerContent onAccept={handleAccept} onReject={handleReject} onCustomize={handleCustomize} />;
}
