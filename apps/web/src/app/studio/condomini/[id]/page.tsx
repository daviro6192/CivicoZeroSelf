'use client';

import { type ReactElement } from 'react';
import { useParams } from 'next/navigation';
import { useContextBreadcrumbPrefix } from '@/hooks/use-context-breadcrumb';
import { CondominoDetailView } from './_view';

export default function CondominoDetailPage(): ReactElement {
  const params = useParams();
  const condominoId = params.id as string;
  const ctxPrefix = useContextBreadcrumbPrefix();

  return <CondominoDetailView condominoId={condominoId} ctxPrefix={ctxPrefix} />;
}
