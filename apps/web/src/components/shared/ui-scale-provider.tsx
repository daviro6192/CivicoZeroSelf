'use client';

import { type ReactElement } from 'react';
import { useUiScale } from '@/hooks/use-ui-scale';

export function UiScaleProvider(): ReactElement | null {
  useUiScale();
  return null;
}
