import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

// Fragment routes survive reloads in Tauri without a server route fallback.
export function useRouteHash() {
  return useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => ''
  );
}
