import { useEffect, useRef } from 'react';

/**
 * Stack of open overlays (modals, pickers, scanners, …) that a "back" action
 * should close first, newest on top. Pure React so it can live in the shared
 * UI: on the website nothing ever pops it; the app's Android back button
 * handler (app/src/lib/backStack.ts) does.
 */
type Entry = { id: number; close: () => void };
const stack: Entry[] = [];
let nextId = 1;

/**
 * Registers an overlay on the back stack while `active`. `onClose` may change
 * between renders; the newest one is always used.
 */
export function useBackClose(onClose: () => void, active = true): void {
  const ref = useRef(onClose);
  ref.current = onClose;
  // The order is taken in the render where the overlay becomes active, not in
  // the effect: effects run child-first, so a modal mounting together with a
  // nested one (form + auto-opened scanner) would otherwise land above its
  // child. Render order is parent-first.
  const order = useRef(0);
  if (active && !order.current) order.current = nextId++;
  useEffect(() => {
    if (!active) return;
    const entry: Entry = { id: order.current, close: () => ref.current() };
    stack.push(entry);
    stack.sort((a, b) => a.id - b.id);
    return () => {
      const i = stack.indexOf(entry);
      if (i >= 0) stack.splice(i, 1);
      order.current = 0; // re-opened later → newest again
    };
  }, [active]);
}

/** Closes the top-most registered overlay; false if none was open. */
export function closeTopOverlay(): boolean {
  const top = stack[stack.length - 1];
  if (!top) return false;
  top.close();
  return true;
}
