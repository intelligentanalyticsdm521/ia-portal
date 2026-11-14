import { useIsAuthenticated, useMsal } from '@azure/msal-react';
import { InteractionStatus } from '@azure/msal-browser';
import { Navigate } from 'react-router-dom';
import { useAccessToken } from '../auth/useAccessToken';
import type { CSSProperties } from 'react';
import { BRAND, SIGN_IN } from "../config/brand";
import { LEGAL_LINKS } from "../config/legalLinks";

// The sign-in white label (T18, Brandon 11 Nov 2026): this page's name, logo
// and colors come from the address's white label (SIGN_IN, config/brand.ts),
// never from the app brand's stylesheet. Inline CSS variables are not touched
// by the stylesheet recolor, so with the IDA brand switch ON the IA address
// still signs in wearing IA while the app behind it is IDA.
const SIGN_IN_COLORS = {
  '--signin-primary': SIGN_IN.primary,
  '--signin-primary-hover': SIGN_IN.primaryHover,
} as CSSProperties;

// Public welcome / sign-in page (OUR code). Sign In / Create account hand off
// to the CIAM (Entra External ID) hosted credential page.
export function LandingPage() {
  const isAuthenticated = useIsAuthenticated();
  const { inProgress } = useMsal();
  const { login } = useAccessToken();

  // Already signed in (valid MSAL session / SSO) → go straight into the
  // portal. No "Sign In → Go to Portal" two-step, and no button flip.
  if (isAuthenticated) {
    return <Navigate to="/app/overview" replace />;
  }

  // MSAL still starting up or processing a redirect — we don't yet KNOW the
  // auth state. Show a minimal branded splash instead of flashing the Sign In
  // button (which is what made it look like it "flipped").
  if (inProgress === InteractionStatus.Startup || inProgress === InteractionStatus.HandleRedirect) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-6" style={SIGN_IN_COLORS} data-signin-white-label={SIGN_IN.whiteLabelKey}>
        <img src={SIGN_IN.logo} alt={SIGN_IN.name} className="w-60 h-auto opacity-90" />
        <div className="mt-8 h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-[var(--signin-primary)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-gray-900 flex flex-col items-center justify-center px-6" style={SIGN_IN_COLORS} data-signin-white-label={SIGN_IN.whiteLabelKey}>
      <div className="w-full max-w-sm flex flex-col items-center text-center">
        {/* The address's white label lockup (IA's on the IA address), exported crisp. */}
        <img src={SIGN_IN.logo} alt={SIGN_IN.name} className="w-60 h-auto" />

        <h1 className="mt-10 text-[28px] font-semibold leading-tight tracking-tight text-gray-900">
          Welcome to {SIGN_IN.name}
        </h1>
        <p className="mt-2 text-[15px] text-gray-500">
          Smarter software that grows with you
        </p>

        <button
          type="button"
          onClick={() => login()}
          className="mt-9 w-full rounded-xl bg-[var(--signin-primary)] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--signin-primary-hover)]"
        >
          Sign In
        </button>
        <p className="mt-4 text-sm text-gray-500">
          New here?{' '}
          <button
            type="button"
            onClick={() => login({ create: true })}
            className="font-semibold text-gray-900 underline-offset-2 hover:underline"
          >
            Create an account
          </button>
        </p>
      </div>

      <div className="mt-14 text-center text-sm text-gray-400">
        Need a new service?{' '}
        <a
          href={`mailto:${BRAND.contactEmail}?subject=New%20service%20request`}
          className="font-medium text-gray-600 underline-offset-2 hover:underline"
        >
          Contact us
        </a>
      </div>

      {/* The terms the person signs in under: this address's brand (src/config/legalLinks.ts). */}
      <div className="mt-6 text-center text-xs text-gray-400">
        <a href={LEGAL_LINKS.terms} target="_blank" rel="noopener" className="underline-offset-2 hover:underline">Terms</a>
        {' · '}
        <a href={LEGAL_LINKS.privacy} target="_blank" rel="noopener" className="underline-offset-2 hover:underline">Privacy</a>
      </div>
    </div>
  );
}
