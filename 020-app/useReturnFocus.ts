/**
 * Keyboard focus rules for the drawer, Edit Layout panel, and the popups.
 *
 * A panel that opens from the keyboard takes focus, so its content comes next for
 * keyboard and screen-reader users. Closing it returns focus to the control that
 * opened it instead of the top of the page.
 */
import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';

/**
 * Moves focus into a panel when it opens and back when it closes.
 *
 * @param ref - Focusable element inside the panel.
 * @param mode - `always` takes focus; `keyboard` leaves it alone after a mouse click,
 *   so a presenter can click a card and keep using the arrow keys.
 */
export function useReturnFocus(ref: RefObject<HTMLElement | null>, mode: 'always' | 'keyboard'): void {
  useLayoutEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const panel = ref.current?.closest('aside, [role="dialog"]') ?? ref.current;
    if (mode === 'always' || opener?.matches(':focus-visible')) ref.current?.focus();
    return () => {
      // Skip the return when the reader already moved focus somewhere else.
      if (panel?.contains(document.activeElement) && opener?.isConnected) opener.focus();
    };
  }, [ref, mode]);
}
