import { type ReactElement, type ReactNode } from 'react';

export default function PricingLayout({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-500 to-primary-600 px-4 sm:px-6 py-12 overflow-x-hidden">
      {children}
    </div>
  );
}
