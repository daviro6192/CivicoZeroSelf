'use client';

import { useState, useEffect } from 'react';

export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect((): (() => void) => {
    const id = setTimeout((): void => {
      setDebounced(value);
    }, delay);
    return (): void => {
      clearTimeout(id);
    };
  }, [value, delay]);

  return debounced;
}
