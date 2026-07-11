'use client';

import { useEffect, type ReactElement } from 'react';
import { toast } from 'sonner';
import { ApiClientError } from '@/lib/api-client';
import { resolveErrorMessage } from '@/lib/error-messages';

export function ApiErrorListener(): ReactElement | null {
  useEffect(() => {
    const onApiError = (e: Event): void => {
      const error = (e as CustomEvent<ApiClientError>).detail;
      const message = resolveErrorMessage({
        code: error.code,
        message: error.rawMessage ?? error.message,
        statusCode: error.statusCode,
      });
      toast.error(message, { id: error.code });
    };
    window.addEventListener('api:error', onApiError);
    return (): void => {
      window.removeEventListener('api:error', onApiError);
    };
  }, []);

  return null;
}
