import { useCallback, useMemo, useState } from 'react';
import type { UseReanimatedModalResult } from './types';

export function useReanimatedModal(): UseReanimatedModalResult {
  const [isOpen, setIsOpen] = useState(false);
  const open = useCallback(() => setIsOpen(true), []);
  const close = useCallback(() => setIsOpen(false), []);
  const props = useMemo(
    () => ({ visible: isOpen, onClose: close }),
    [isOpen, close]
  );
  return { isOpen, open, close, props };
}
