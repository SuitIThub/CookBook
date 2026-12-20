import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { closeTopOverlay } from '@dashboard/backStack';

export { useBackClose, closeTopOverlay } from '@dashboard/backStack';

/** react-router (BrowserRouter) stores its history index in history.state.idx. */
function historyIndex(): number {
  const idx = (window.history.state as { idx?: number } | null)?.idx;
  return typeof idx === 'number' ? idx : 0;
}

/**
 * Android hardware/gesture "back" button. Without a backButton listener
 * Android finishes the activity, i.e. the app closes on every back press.
 * Order of precedence:
 *   1. close the top-most open overlay registered via useBackClose()
 *   2. go back one entry in the router history
 *   3. not on the start page → go to the start page
 *   4. on the start page with no history → leave the app
 */
export function installBackButton(navigate: (to: string | number, opts?: { replace?: boolean }) => void, getPath: () => string): () => void {
  if (!Capacitor.isNativePlatform()) return () => {};
  const handle = App.addListener('backButton', () => {
    if (closeTopOverlay()) return;
    if (historyIndex() > 0) {
      navigate(-1);
      return;
    }
    if (getPath() !== '/') {
      navigate('/', { replace: true });
      return;
    }
    void App.exitApp();
  });
  return () => {
    void handle.then((h) => h.remove());
  };
}
