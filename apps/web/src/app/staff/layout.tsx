'use client';

import { type ReactElement, type ReactNode } from 'react';
import { StaffLayout } from '@/components/layout/staff-layout';

interface StaffRouteLayoutProps {
  children: ReactNode;
}

export default function StaffRouteLayout({ children }: StaffRouteLayoutProps): ReactElement {
  return <StaffLayout>{children}</StaffLayout>;
}
