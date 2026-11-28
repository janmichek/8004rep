import { useEffect, type RefObject } from 'react';

/**
 * Close a popover on outside pointer-down or Escape. Shared by the select and
 * the wallet menu so both triggers behave the same.
 */
export function useDismiss(
  root: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void
): void {
  useEffect(() => {
    if (!open) return undefined;

    function pointer(event: MouseEvent) {
      if (root.current && event.target instanceof Node && !root.current.contains(event.target)) {
        onClose();
      }
    }

    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('mousedown', pointer);
    document.addEventListener('keydown', key);

    return () => {
      document.removeEventListener('mousedown', pointer);
      document.removeEventListener('keydown', key);
    };
  }, [root, open, onClose]);
}
