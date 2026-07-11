import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';
import { Providers } from '@/app/providers';
import { Toaster } from '@/components/ui/sonner';
import { ApiErrorListener } from '@/components/shared/api-error-listener';
import { UiScaleProvider } from '@/components/shared/ui-scale-provider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' });
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains' });

export const metadata: Metadata = {
  title: 'Civico Zero',
  description: 'Piattaforma SaaS per amministratori condominiali',
};

export default function RootLayout({ children }: { children: React.ReactNode }): React.ReactElement {
  return (
    <html lang="it" className={cn(inter.variable, jakarta.variable, jetbrains.variable, 'font-sans')}>
      <body className="min-h-screen bg-gray-50 font-sans antialiased">
        <UiScaleProvider />
        <Providers>{children}</Providers>
        <ApiErrorListener />
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
