import { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { initMsal } from '../auth/pca';
import { PENDING_KEY, pendingReturn } from '../lib/connectYourAi';

export function AuthCallbackPage() {
  // Ensure MSAL init runs (it processes redirect globally).
  useEffect(() => {
    void initMsal();
  }, []);

  // After init, we can go into the app; a Connect your AI request that sent the person to sign in
  // goes back to its consent page (only that page's own address is ever followed).
  let back: string | null = null;
  try { back = pendingReturn(sessionStorage.getItem(PENDING_KEY)); } catch { back = null; }
  return <Navigate to={back || "/app/overview"} replace />;
}
