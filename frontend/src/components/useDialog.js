import { useEffect, useRef } from 'react';

// Trap focus even when controls are temporarily disabled, and restore the trigger.
export function useDialog(ref, onClose, enabled = true) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!enabled) return;
    const previous = document.activeElement;
    const dialog = ref.current;
    if (!dialog) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => [...dialog.querySelectorAll('button, input, select, textarea, a[href], [tabindex="0"]')]
      .filter(el => !el.matches(':disabled') && el.tabIndex >= 0 && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    const focusFirst = () => (focusable()[0] || dialog).focus();
    focusFirst();
    const guard = e => { if (!dialog.contains(e.target)) focusFirst(); };
    const keydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); closeRef.current(); return; }
      if (e.key !== 'Tab') return;
      const items = focusable(), first = items[0], last = items[items.length - 1];
      if (!first) { e.preventDefault(); dialog.focus(); return; }
      if (e.shiftKey && (document.activeElement === first || !items.includes(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !items.includes(document.activeElement))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keydown);
    document.addEventListener('focusin', guard);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('focusin', guard);
      document.body.style.overflow = oldOverflow;
      if (previous?.isConnected && previous.getClientRects().length) previous.focus();
    };
  }, [ref, enabled]);
}
