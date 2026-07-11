'use client';

import { useEffect, useState, useCallback } from 'react';

export type UiScale = 'small' | 'medium' | 'large';

const STORAGE_KEY = 'civicozero:ui-scale';

const SCALE_MAP: Record<UiScale, string> = {
  small: '1',
  medium: '1.1',
  large: '1.2',
};

function readScale(): UiScale {
  if (typeof window === 'undefined') {return 'small';}
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === 'small' || stored === 'medium' || stored === 'large') {
    return stored;
  }
  return 'small';
}

function applyScale(scale: UiScale): void {
  if (typeof document === 'undefined') {return;}
  document.documentElement.style.setProperty('--font-scale', SCALE_MAP[scale]);
}

export function useUiScale(): { scale: UiScale; setScale: (s: UiScale) => void } {
  const [scale, setScaleState] = useState<UiScale>('small');

  useEffect(() => {
    const initial = readScale();
    setScaleState(initial);
    applyScale(initial);
  }, []);

  const setScale = useCallback((next: UiScale) => {
    setScaleState(next);
    applyScale(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, next);
    }
  }, []);

  return { scale, setScale };
}
