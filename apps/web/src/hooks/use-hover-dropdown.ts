import { useRef, useState } from 'react';

export interface HoverDropdownState {
  open: boolean;
  onEnter: () => void;
  onLeave: () => void;
  close: () => void;
}

export function useHoverDropdown(closeDelay = 200): HoverDropdownState {
  const [open, setOpen] = useState(false);
  const timeout = useRef<NodeJS.Timeout | null>(null);

  const onEnter = (): void => {
    if (timeout.current) {
      clearTimeout(timeout.current);
    }
    setOpen(true);
  };

  const onLeave = (): void => {
    timeout.current = setTimeout(() => {
      setOpen(false);
    }, closeDelay);
  };

  const close = (): void => {
    setOpen(false);
  };

  return { open, onEnter, onLeave, close };
}
