import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

import { AuthProvider } from './auth/AuthProvider';
import { initMsal } from './auth/pca';
import { installDevAuthFetch } from './lib/devAuth';
import { registerShellWorker } from './lib/shellWorker';
import { applyBrandChrome } from './lib/brandChrome';
import { consumeBusinessHandoff } from './lib/businessAddress';

// LOCAL DEV ONLY — attach x-dev-tenant to loopback API calls so the Portal can
// run without CIAM. No-op unless VITE_DEV_AUTH=1, and Vite compiles it out of a
// production build entirely. Must run before anything issues a fetch.
installDevAuthFetch();

// Brand by host (10 Nov 2026): the web address decides the brand. For the
// Intelligent Analytics address this does nothing (index.html and the
// stylesheet already are IA); for the IDA address it swaps the tab title and
// icons and recolors the platform chrome before the first render.
applyBrandChrome();

// Your businesses (17 Nov 2026): a business picked on the other address arrives as
// ?open_business=<id>. Remember it for this tab and take it off the address before
// sign-in runs (lib/businessAddress.ts); AppGate honors it only for the person's own
// businesses.
consumeBusinessHandoff();

// 2026-06-13 — Stale-chunk recovery. When the Portal redeploys, the JS chunk
// hashes in the new build don't match the chunks the user's already-loaded
// SPA shell knows about. Any lazy-imported page (Vite code-splits each route)
// fails to fetch its chunk and the page renders blank. Vite emits a
// `vite:preloadError` event for exactly this case — reload to pick up the
// fresh index.html + new chunk names.
//
// `preventDefault()` stops React's error boundary from showing the
// "Something went wrong" screen during the half-second before the reload
// fires. One-shot: only reload once per session to avoid loops if the
// reload itself triggers another preload error.
let preloadReloaded = false;
window.addEventListener('vite:preloadError', (e) => {
  if (preloadReloaded) return;
  preloadReloaded = true;
  e.preventDefault();
  console.warn('[portal] stale chunk after deploy: reloading');
  window.location.reload();
});

// Mobile app scope (23 Oct 2026): the service worker that shows the offline
// page with no signal. It caches only the hashed build files, never
// index.html, so the stale-chunk reload above still always gets a fresh page
// (see public/sw.js).
registerShellWorker();

async function bootstrap() {
  await initMsal();

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <AuthProvider>
        <App />
      </AuthProvider>
    </React.StrictMode>
  );
}

bootstrap().catch((err) => {
  console.error('MSAL bootstrap failed:', err);
});
