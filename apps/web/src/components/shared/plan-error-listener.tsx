'use client';

import { useEffect, type ReactElement } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ApiClientError } from '@/lib/api-client';

export function PlanErrorListener(): ReactElement | null {
  const router = useRouter();

  useEffect(() => {
    const onLocked = (): void => {
      router.push('/studio/upgrade');
    };
    const onLimit = (e: Event): void => {
      const detail = (e as CustomEvent<ApiClientError>).detail;
      toast.error(detail.message || 'Hai raggiunto il limite del tuo piano', {
        action: {
          label: 'Passa a Pro',
          onClick: (): void => {
            router.push('/studio/upgrade');
          },
        },
      });
    };
    window.addEventListener('plan:feature-locked', onLocked);
    window.addEventListener('plan:limit-reached', onLimit);
    return (): void => {
      window.removeEventListener('plan:feature-locked', onLocked);
      window.removeEventListener('plan:limit-reached', onLimit);
    };
  }, [router]);

  return null;
}
