import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft, Search } from 'lucide-react';
import { useBreakpoint } from '../hooks/useBreakpoint';
import { useAppState } from '../app/AppState';
import { useAccessToken } from '../auth/useAccessToken';
import { AccountMenu } from './AccountMenu';
import { useSignIns } from '../auth/useSignIns';
import { ArgusBalanceBadge } from './ArgusBalanceBadge';
import { BusinessPicker } from './BusinessPicker';
import { DevBusinessPicker } from './DevBusinessPicker';
import { FounderTenantPicker } from './FounderTenantPicker';
import { OwnBusinessPicker } from './OwnBusinessPicker';
import { GlobalSearch } from './GlobalSearch';
import { GuidedTourLauncher } from './GuidedTourLauncher';
import { LocationPicker } from './oliver/LocationPicker';
import { DEV_AUTH } from '../lib/devAuth';
import { getEmergencyActAsState } from '../lib/emergencyActAs';
import { BRAND } from "../config/brand";
import { useBusinessBrand } from "../hooks/useBusinessBrand";
import { ownPickerApplies, type VerifyTenant } from '../lib/businessAddress';

/** A per-tab flag AppGate writes ('true'), read without throwing. */
function readSessionFlag(key: string): boolean {
  try { return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(key) === 'true'; } catch { return false; }
}

export function HeaderBar() {
  const { active, bootstrap, activeTenantId } = useAppState();
  const agencyBrand = useBusinessBrand();
  const { activeAccount, logout } = useAccessToken();
  const isSuperUser = !!bootstrap?.user?.isSuperUser;
  // Business groups (11 Nov 2026): the client business picker. Never for IA staff: a super user
  // (the founder picker is theirs), a founder or agency team member, a consultant workspace tab,
  // or an emergency session. The API refuses anyone acting inside a client's business as well.
  const inClientBusiness = readSessionFlag('iadm.portal.consultantWorkspace.v1') || !!getEmergencyActAsState();
  const isStaff = isSuperUser || !!bootstrap?.user?.isFounder || !!bootstrap?.user?.agencyGrant
    || inClientBusiness;
  // Your businesses (17 Nov 2026, mockup MOCKUP_FOUNDER_BUSINESS_PICKER_2026-11-17, approved): staff
  // in their OWN business with two or more of them (Intelligent Analytics and IDA) get the
  // business picker of their own businesses. Never a super user, a consultant tab or an emergency
  // session; with one business, the greeting as before.
  const showOwnPicker = ownPickerApplies({
    isSuperUser,
    isStaff,
    inClientBusiness,
    tenants: (bootstrap?.tenants || []) as VerifyTenant[],
    activeTenantId: activeTenantId || active?.tenant?.tenantId || null,
  });
  const [searchOpen, setSearchOpen] = useState(false);
  // In-app Back (phone-width audit, 23 Oct 2026): an installed app has no
  // browser Back button. Phone and tablet, and only when there is somewhere to
  // go back to inside the Portal (react-router marks the first entry "default").
  const location = useLocation();
  const navigate = useNavigate();
  const { isDesktop } = useBreakpoint();
  const canGoBack = !isDesktop && location.key !== 'default';

  const tenantLabel = active?.tenant?.tenantFullName || active?.tenant?.tenantName || 'Your account';
  const rawUserLabel = active?.user?.displayName || activeAccount?.name || activeAccount?.username || 'Signed in';
  const userLabel = rawUserLabel === 'unknown' ? 'Signed in' : rawUserLabel;
  // Several sign-ins (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08): the account menu's Switch sign-in,
  // Add another sign-in and Sign out of all; the open business is remembered as this sign-in's business.
  const signIns = useSignIns(active?.tenant?.tenantFullName || active?.tenant?.tenantName || null);
  const userEmail = activeAccount?.username || '';

  // F-117 — Cmd/Ctrl+K opens global search palette from anywhere
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    }
    // The phone tab bar's Search slot (mobile app scope) opens the same palette.
    function onOpenSearch() { setSearchOpen(true); }
    document.addEventListener('keydown', onKey);
    window.addEventListener('iadm:open-search', onOpenSearch);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('iadm:open-search', onOpenSearch);
    };
  }, []);

  return (
    <header className="iadm-header" style={agencyBrand?.colors.primary ? { background: agencyBrand.colors.primary } : undefined}>
      <div className="iadm-header-inner">
        <div className="flex shrink-0 items-center gap-1">
        {canGoBack && (
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Back"
            title="Back"
            data-app-back
            className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white/80 hover:bg-white/10"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}
        <Link to="/app/overview" className="flex shrink-0 items-center gap-3">
          {/* The brand's top-bar logo (IA: the I6 white cut, Brandon 15 Nov 2026). A phone caps its width
              at 160 px (the IA website caps it at 168), so the wide one-line IA logo never crowds the bar. */}
          {/* Question 10 (agency platform, switched off by default): a client of an agency with a
              brand sees its agency's logo for dark backgrounds here, on its main color; everyone else the brand above. */}
          {agencyBrand?.logoHorizontalOnDark
            ? <img src={agencyBrand.logoHorizontalOnDark} alt={agencyBrand.name} className="h-8 w-auto max-w-none object-contain object-left max-md:h-7 max-md:max-w-[160px]" />
            : <img src={BRAND.logoHorizontal} alt={BRAND.platformName} className="h-8 w-auto max-w-none object-contain object-left max-md:h-7 max-md:max-w-[160px]" />}
        </Link>
        </div>

        <div className="iadm-header-right flex min-w-0 items-center gap-3 max-desk:gap-2">
          {/* F-117 — search trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden md:inline-flex shrink-0 items-center gap-2 rounded-md border border-white/20 bg-white/5 px-3 py-1.5 max-desk:px-2 text-xs text-white/70 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Search"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="max-desk:sr-only">Search…</span>
            <kbd className="hidden desk:inline-block text-[10px] font-mono bg-white/10 px-1 py-0.5 rounded">⌘K</kbd>
          </button>
          {/* A phone's Search (IDA apps, 11 Nov 2026): the tab bar's Search slot became Reports,
              so search is an icon here, the same search. */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-full text-white/80 hover:bg-white/10 md:hidden"
            aria-label="Search"
            data-phone-search
          >
            <Search className="h-5 w-5" />
          </button>

          {/* F-119 — guided tours launcher */}
          <GuidedTourLauncher />

          {/* OLIVER multi-location — renders only on an OLIVER surface for a
              business with 2+ active locations (or on Business). */}
          <LocationPicker />

          {/* ARGUS AI credit balance badge — clickable popover w/ buy + usage */}
          <ArgusBalanceBadge />

          {/* Founder super-user tenant picker — Design Option C. Only rendered
              when bootstrap.user.isSuperUser is true (SUPER_ADMIN platform
              role). Replaces the static "Welcome, X" tenant greeting so the
              founder can switch context without leaving their auth session. */}
          {isSuperUser ? (
            // Below the desktop breakpoint the picker gets a fixed share of the
            // header (it truncates) so the logo and account menu keep theirs.
            <div className="hidden min-w-0 overflow-hidden md:block max-desk:max-w-[170px]">
              <FounderTenantPicker />
            </div>
          ) : showOwnPicker ? (
            // Your businesses (approved 17 Nov 2026): the same place and width as the business picker.
            <div className="iadm-header-pill min-w-0 max-md:max-w-[150px] max-desk:max-w-[220px]">
              <OwnBusinessPicker />
            </div>
          ) : isStaff ? (
            // The greeting needs a desktop's width; on a tablet it wrapped to
            // four lines and pushed the account menu off the screen.
            <div className="hidden desk:block iadm-header-tenant" aria-label="Business greeting">
              <span className="text-white/70">Welcome,</span> <span className="font-medium text-white">{tenantLabel}</span>
            </div>
          ) : (
            // Business groups (mockup MOCKUP_BUSINESS_GROUP_2026-11-11, approved 11 Nov 2026): the
            // business picker sits where the greeting was, beside the account menu. It shows the
            // greeting itself when there is nothing to pick (one business, no right to add one).
            <div className="iadm-header-pill min-w-0 max-md:max-w-[150px] max-desk:max-w-[220px]">
              <BusinessPicker
                fallback={
                  <div className="hidden desk:block iadm-header-tenant" aria-label="Business greeting">
                    <span className="text-white/70">Welcome,</span> <span className="font-medium text-white">{tenantLabel}</span>
                  </div>
                }
              />
            </div>
          )}

          {/* LOCAL DEV ONLY, and only where the founder picker is not. Under
              VITE_DEV_AUTH=1 the backend resolves the dev user from the business
              in the x-dev-tenant header, and most fixture businesses resolve to
              somebody with no platform role — no founder picker, and no way out
              of that business but editing .env.local and restarting Vite. This
              switches the same per-tab key the founder picker writes
              (lib/actAsSession.ts), so there is one mechanism either way.

              DEV_AUTH is inlined by Vite at build time, so a production build
              folds this to `false && …` and rollup drops the component.
              See components/DevBusinessPicker.tsx. */}
          {DEV_AUTH && !isSuperUser && (
            <div className="hidden min-w-0 overflow-hidden md:block max-desk:max-w-[170px]">
              <DevBusinessPicker />
            </div>
          )}

          <div className="iadm-header-account"><AccountMenu userLabel={userLabel} userEmail={userEmail} onSignOut={() => logout()} signIns={signIns} /></div>
        </div>
      </div>

      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
