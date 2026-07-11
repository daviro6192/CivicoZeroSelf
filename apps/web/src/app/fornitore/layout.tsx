'use client';

import { type ReactElement, type ReactNode } from 'react';
import { SupplierLayout } from '@/components/layout/supplier-layout';

export default function FornitoreRouteLayout({ children }: { children: ReactNode }): ReactElement {
  return <SupplierLayout>{children}</SupplierLayout>;
}
