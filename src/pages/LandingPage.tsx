import { useIsAuthenticated, useMsal } from '@azure/msal-react';
import { InteractionStatus } from '@azure/msal-browser';
import { Navigate } from 'react-router-dom';
import { useAccessToken } from '../auth/useAccessToken';
import { useEffect, type CSSProperties } from 'react';
import { SIGN_IN } from "../config/brand";
import { LEGAL_LINKS } from "../config/legalLinks";

// The sign-in white label (T18, Brandon 11 Nov 2026): this page's name, logo
// and colors come from the address's white label (SIGN_IN, config/brand.ts),
// never from the app brand's stylesheet. Inline CSS variables are not touched
// by the stylesheet recolor, so with the IDA brand switch ON the IA address
// still signs in wearing IA while the app behind it is IDA.
const SIGN_IN_COLORS = {
  '--signin-primary': SIGN_IN.primary,
  '--signin-primary-hover': SIGN_IN.primaryHover,
  '--signin-text': SIGN_IN.look.text,
  '--signin-muted': SIGN_IN.look.muted,
  '--signin-link': SIGN_IN.look.link,
  background: SIGN_IN.look.background,
} as CSSProperties;
// Midnight (IDA AI, Brandon 15 Nov 2026): Sora headings like getida.ai, the HD logo with a soft glow, a pill button.
// Light (the IA white label): Manrope headings like the new IA website, the I6 logo.
const MIDNIGHT = SIGN_IN.look.theme === 'midnight';
const HEADING_FONT: CSSProperties = { fontFamily: SIGN_IN.look.headingFont };
const LOGO_CLASS = MIDNIGHT ? 'w-44 h-auto drop-shadow-[0_0_36px_rgba(139,61,255,0.45)]' : 'w-60 h-auto';
function useHeadingFont() {
  useEffect(() => {
    if (!SIGN_IN.look.headingFontHref || document.getElementById('signin-heading-font')) return;
    const l = document.createElement('link');
    l.id = 'signin-heading-font';
    l.rel = 'stylesheet';
    l.href = SIGN_IN.look.headingFontHref;
    document.head.appendChild(l);
  }, []);
}
// How to reach this address's brand (IDA AI: getida.ai; never IA's email on the IDA address).
const NEW_SERVICE_HREF = SIGN_IN.contact.newService;
const NEW_SERVICE_TAB = /^https?:/i.test(NEW_SERVICE_HREF) ? { target: '_blank', rel: 'noopener' } : {};

// Public welcome / sign-in page (OUR code). Sign In / Create account hand off
// to the CIAM (Entra External ID) hosted credential page.
export function LandingPage() {
  const isAuthenticated = useIsAuthenticated();
  const { inProgress } = useMsal();
  const { login } = useAccessToken();
  useHeadingFont();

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
      <div className="min-h-screen flex flex-col items-center justify-center px-6" style={SIGN_IN_COLORS} data-signin-white-label={SIGN_IN.whiteLabelKey}>
        <img src={SIGN_IN.logo} alt={SIGN_IN.name} className={`${LOGO_CLASS} opacity-90`} />
        <div className="mt-8 h-5 w-5 animate-spin rounded-full border-2 border-gray-200/30 border-t-[var(--signin-primary)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-[var(--signin-text)] flex flex-col items-center justify-center px-6" style={SIGN_IN_COLORS} data-signin-white-label={SIGN_IN.whiteLabelKey} data-signin-look={SIGN_IN.look.theme}>
      <div className="w-full max-w-sm flex flex-col items-center text-center">
        {/* The address's white label lockup (IA's on the IA address), exported crisp. */}
        <img src={SIGN_IN.logo} alt={SIGN_IN.name} className={LOGO_CLASS} />

        <h1 className="mt-10 text-[28px] font-semibold leading-tight tracking-tight text-[var(--signin-text)]" style={HEADING_FONT}>
          Welcome to {SIGN_IN.name}
        </h1>
        <p className="mt-2 text-[15px] text-[var(--signin-muted)]">
          {SIGN_IN.look.tagline}
        </p>

        <button
          type="button"
          onClick={() => login()}
          style={HEADING_FONT}
          className={`mt-9 w-full ${MIDNIGHT ? 'rounded-full shadow-[0_0_24px_rgba(139,61,255,0.35)]' : 'rounded-xl shadow-sm'} bg-[var(--signin-primary)] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--signin-primary-hover)]`}
        >
          Sign In
        </button>
        <p className="mt-4 text-sm text-[var(--signin-muted)]">
          New here?{' '}
          <button
            type="button"
            onClick={() => login({ create: true })}
            className="font-semibold text-[var(--signin-link)] underline-offset-2 hover:underline"
          >
            Create an account
          </button>
        </p>
      </div>

      <div className="mt-14 text-center text-sm text-[var(--signin-muted)] opacity-80">
        Need a new service?{' '}
        <a
          href={NEW_SERVICE_HREF}
          {...NEW_SERVICE_TAB}
          className="font-medium text-[var(--signin-link)] underline-offset-2 hover:underline"
        >
          Contact us
        </a>
      </div>

      {/* The terms the person signs in under: this address's brand (src/config/legalLinks.ts). */}
      <div className="mt-6 text-center text-xs text-[var(--signin-muted)] opacity-70">
        <a href={LEGAL_LINKS.terms} target="_blank" rel="noopener" className="underline-offset-2 hover:underline">Terms</a>
        {' · '}
        <a href={LEGAL_LINKS.privacy} target="_blank" rel="noopener" className="underline-offset-2 hover:underline">Privacy</a>
      </div>
    </div>
  );
}
