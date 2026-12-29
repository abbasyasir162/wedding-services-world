import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    let refreshing = false;
    const hadController = Boolean(navigator.serviceWorker.controller);

    const triggerReloadOnce = () => {
      if (refreshing) return;
      try {
        const last = Number(sessionStorage.getItem('wsw_sw_reloaded_at') || '0');
        if (Date.now() - last < 15000) return;
        sessionStorage.setItem('wsw_sw_reloaded_at', String(Date.now()));
      } catch {
        // Ignore storage errors
      }
      refreshing = true;
      window.location.reload();
    };

    // Automatically reload once when a newer published version takes over
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) triggerReloadOnce();
    });

    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        const checkUpdate = () => {
          if (navigator.onLine) {
            reg.update().catch(() => {});
          }
        };

        // If a new worker is already waiting, activate it immediately
        if (reg.waiting) {
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        }

        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              newWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });

        // Proactively check for new app updates on resume, reconnect, and every 10 minutes
        checkUpdate();
        window.setInterval(checkUpdate, 10 * 60 * 1000);
        document.addEventListener('visibilitychange', () => {
          if (!document.hidden) checkUpdate();
        });
        window.addEventListener('online', checkUpdate);
      })
      .catch(() => {
        // Service worker registration skipped if blocked in embedded preview
      });
  });
}
