/**
 * SettingsRoutes — per-route page wrappers for the hamburger-menu settings.
 *
 * Phase 1A of the OLIVER nav/settings split (2026-05-25):
 *   - Hamburger menu lists every tenant setting as a separate menu item.
 *   - Each menu item navigates to its own URL.
 *   - Pages share a common <SettingsLayout> chrome (title + back link to
 *     /app/settings hub).
 *
 * The legacy tabbed TenantSettings page still works at /app/settings — these
 * routes simply give each tab its own permanent URL. Tab content is reused
 * via the named exports (OrganizationTab, TeamTab, etc.) on TenantSettings.tsx
 * so there is exactly one implementation per setting.
 *
 * Settings that live in OLIVER feature pages (Team Access, Templates,
 * Booking, Territories, SLA) are NOT re-wrapped here — the AccountMenu links
 * point directly at their existing /app/services/oliver_* routes so we
 * don't duplicate the UI.
 */
import { Link } from 'react-router-dom';
import { planCardIdFromHash } from '../../lib/planCardHash';
import { useEffect } from 'react';
import { ChevronLeft } from 'lucide-react';
import { safeReturn } from '../../arion/build/logoRules';
import { AddonsSection } from '../../components/billing/AddonsSection';
import { GroupBillCard } from '../../components/billing/GroupBillCard';
import { AgencyClientAccessCard } from '../../components/agency/AgencyClientAccessCard';
import { useAgencyWorkspace } from '../../hooks/useAgencyWorkspace';
import { IdaLearningPanel } from '../../components/ida/IdaLearningPanel';
import { IDA_LEARNING_WORDS } from '../../lib/idaLearning';
import {
  OrganizationTab,
  SubscriptionBillingTab,
  TeamTab,
  ConnectedAccountsTab,
  DataPrivacyTab,
} from './TenantSettings';
import { CloseAccountTab } from './CloseAccountTab';

function SettingsLayout({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <Link
          to="/app/settings"
          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          All settings
        </Link>
      </div>
      <section className="rounded-lg border bg-white p-5">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      </section>
      <section className="rounded-lg border bg-white p-5">{children}</section>
    </div>
  );
}

export function BusinessProfileSettingsPage() {
  return (
    <SettingsLayout
      title="Business Profile"
      description="Shared business info: used on invoices, quotes, portals, and emails across all products."
    >
      <OrganizationTab />
    </SettingsLayout>
  );
}

export function PlanPricingSettingsPage() {
  // 23 Oct 2026: OLIVER's add-ons are bought here too (they had a menu row of their own). 16 Nov 2026
  // (item 3.8, walks/MOCKUP_ADDON_PURCHASE_2026-11-10): every product's add-ons, AddonsSection, which
  // shows nothing for a business with none of OLIVER, ARION or SPARK.
  // Opened from setup step B's upgrade link (AI website setup, 6 Nov 2026): the way back to setup.
  const back = safeReturn(new URLSearchParams(window.location.search).get('return'));
  // Opened at a product (3.9 plan limits, 16 Nov 2026: a way-up button goes to
  // /app/settings/plan-pricing#plan-<product>; OLIVER's extra users and storage go to #oliver-addons, which
  // OliverAddonsPanel scrolls to itself): scroll to that card once the plans have loaded (they arrive after the page draws).
  useEffect(() => {
    // D-PLAN-HASH-FORGE-HESTIA (19 Nov 2026): #plan-forge_hestia opens the FORGE card (id plan-forge).
    const id = planCardIdFromHash(window.location.hash);
    if (!id) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = document.getElementById(id);
      if (el || ++tries > 40) {
        window.clearInterval(timer);
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, []);
  const backToSetup = () => {
    // The setup tab opened this one: close it and the owner is back where they were (setup asks the plan again).
    if (window.opener && !window.opener.closed) { try { window.opener.focus(); window.close(); return; } catch { /* fall through */ } }
    if (back) window.location.assign(back);
  };
  return (
    <SettingsLayout
      title="Plan & Pricing"
      description="Manage your subscriptions, see invoice history, and upgrade or downgrade plans."
    >
      {back && (
        <div data-testid="plan-back-to-setup" className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900">
          <span className="flex-1">Change your plan here, then go back to setting up your website. Setup checks your plan again when you return.</span>
          <button type="button" onClick={backToSetup} className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-700">Back to setup</button>
        </div>
      )}
      {/* Business groups (11 Nov 2026): one bill for the group, 50% off the lower plan. Shows
          nothing for a business on its own. */}
      <GroupBillCard />
      <SubscriptionBillingTab />
      <div className="mt-6 border-t pt-5">
        <AddonsSection />
      </div>
    </SettingsLayout>
  );
}

export function TeamMembersSettingsPage() {
  // Rendered WITHOUT <SettingsLayout>: TeamTab is now the real
  // PlatformTeamAccess component, which brings its own page heading and
  // padding. Wrapping it would stack two titles ("Team Members" over "Team
  // access") on the same screen. It keeps the back-link so it still reads as
  // part of Settings.
  return (
    <div className="mx-auto max-w-4xl">
      <div className="px-6 pt-6">
        <Link
          to="/app/settings"
          className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          All settings
        </Link>
      </div>
      <TeamTab />
      {/* MOCKUP_AGENCY_PLATFORM_2026-11-10 screen 4 (16 Nov 2026): an agency's own people
          see which of their clients each person can open. Renders nothing otherwise. */}
      <AgencyClientAccessCard />
    </div>
  );
}

export function IntegrationsSettingsPage() {
  return (
    <SettingsLayout
      title="Connected Accounts & Integrations"
      description="Connect Google, Bing, Apple Business Connect, Stripe, and lead-intake endpoints."
    >
      <ConnectedAccountsTab />
    </SettingsLayout>
  );
}

/* 2026-09-01 — NotificationsSettingsPage and SecuritySettingsPage were DELETED
   along with the tabs behind them. Neither had a backend:
     * Notification Rules toggled five alerts (SSL expiry, performance drop, new
       review, weekly rankings, security scan) that are not implemented anywhere
       in the platform, saving them to localStorage.
     * Security & Compliance set a password policy and session timeout this app
       cannot enforce (sign-in lives with the identity provider), also in
       localStorage, and claimed "Audit log is captured automatically" — while
       platform.audit_log has zero rows and lib/auditLog.js has no callers.
   Sign-in facts that ARE true now live on /app/account -> Sign-in. Their routes
   in App.tsx and their tiles below were removed in the same pass. */

// Close account (D-MISSING-CLOSE-ACCOUNT, 16 Nov 2026): Account menu > Business settings > Close account.
export function CloseAccountSettingsPage() {
  return (
    <SettingsLayout
      title="Close account"
      description="Close this business's account: what happens, a copy of your data first, then confirm."
    >
      <CloseAccountTab />
    </SettingsLayout>
  );
}

/**
 * Account menu > Business settings > IDA Learning (Brandon, 16 Nov 2026, changed decision: ONE switch, ON by
 * default, opt out; lib/idaLearning.ts). It replaced Help improve IDA (/app/settings/help-improve-ida, which
 * now lands here).
 */
export function IdaLearningSettingsPage() {
  return (
    <SettingsLayout title={IDA_LEARNING_WORDS.title} description={IDA_LEARNING_WORDS.description}>
      <IdaLearningPanel />
    </SettingsLayout>
  );
}

export function DataPrivacySettingsPage() {
  return (
    <SettingsLayout
      title="Data & Privacy"
      description="Export your data and review retention policy."
    >
      <DataPrivacyTab />
    </SettingsLayout>
  );
}

/**
 * Hub page shown at /app/settings — replaces the tabbed UI as the default
 * landing. Each tile deep-links to a per-setting route. We still keep
 * TenantSettings.tsx (tabbed) reachable via /app/settings/all for users who
 * prefer the tabbed layout or have bookmarked it.
 */
const SETTINGS_TILES: Array<{
  group: string;
  items: Array<{ to: string; label: string; description: string; external?: boolean }>;
}> = [
  {
    group: 'Business',
    items: [
      { to: '/app/settings/your-business', label: 'Your business', description: 'What a new hire would ask: the kind of business, what you sell, where you work, and what happens when a message comes in' },
      { to: '/app/settings/responder', label: 'The Responder', description: 'Your receptionist: who it answers, what it drafts, and what it may send on its own' },
      { to: '/app/settings/business-profile', label: 'Business Profile', description: 'Name, address, phone, email and hours (logo and colors: Brand Identity)' },
      { to: '/app/settings/brand-identity', label: 'Brand Identity', description: 'Logo, colors, typography, voice, tagline: applies everywhere' },
      { to: '/app/settings/plan-pricing', label: 'Plan & Pricing', description: 'Subscriptions, invoices, plan changes' },
      { to: '/app/settings/usage-plan', label: 'AI and agent usage', description: 'How much of this month you have used, what each agent used, boosts, bigger plans, and which agents are included' },
      { to: '/app/settings/team-members', label: 'Team Members', description: 'Invite users to your organization' },
      { to: '/app/settings/integrations', label: 'Connected Accounts & Integrations', description: 'Google, Bing, Stripe, lead intake' },
      // D-SOCIAL-CHANNELS-NO-ENTRY (16 Nov 2026): Social Channels had no way in once every network was connected.
      { to: '/app/services/my_brand_social_channels', label: 'Social Channels', description: 'Connect, change pages or disconnect LinkedIn, Facebook and Instagram' },
      { to: '/app/settings/sender-domain', label: 'Email Sender Domain', description: 'Send from your own domain: DNS records + verification' },
      { to: '/app/settings/phone-texting', label: 'Phone & texting', description: 'Your numbers, texts used this month, and who has asked you to stop' },
      { to: '/app/settings/ida-learning', label: 'IDA Learning', description: 'IDA learns your business and industry so it works better for you. On unless you turn it off.' },
    ],
  },
  {
    group: 'OLIVER',
    items: [
      { to: '/app/services/oliver_team_access', label: 'Team Access (OLIVER)', description: 'Per-user OLIVER role + service access' },
      { to: '/app/services/oliver_locations', label: 'Locations (OLIVER)', description: 'Business locations: second location needs Business' },
      { to: '/app/services/oliver_templates', label: 'Templates (OLIVER)', description: 'Quote, invoice, and message templates' },
      { to: '/app/services/oliver_booking', label: 'Booking Page (OLIVER)', description: 'Public booking config + availability' },
      { to: '/app/services/oliver_territories', label: 'Territories (OLIVER, Pro)', description: 'Service area zones' },
      { to: '/app/services/oliver_sla_policies', label: 'SLA Policies (OLIVER, Pro)', description: 'Response-time SLAs' },
    ],
  },
  {
    group: 'Platform',
    items: [
      { to: '/app/account', label: 'Account Settings', description: 'Your name, the address you sign in with, and how to change your password' },
      { to: '/app/settings/data-privacy', label: 'Data & Privacy', description: 'Request a copy of your data + retention policy' },
      { to: '/app/settings/close-account', label: 'Close account', description: 'Close this business\'s account: what happens to your products and data' },
    ],
  },
  {
    group: 'Help',
    items: [
      { to: '/app/settings/tutorials', label: 'Tutorials', description: 'Turn the built-in help on or off, see when you last took each tour, or run setup again' },
    ],
  },
];

// MOCKUP_AGENCY_PLATFORM_2026-11-10 (16 Nov 2026): an agency's own people, agency
// platform switched on, get their agency's two settings first.
const AGENCY_TILES = {
  group: 'Your agency',
  items: [
    { to: '/app/settings/team-members', label: 'Your team', description: 'Invite your people and choose which of your clients each one can open' },
    { to: '/app/settings/brand', label: 'Your brand', description: 'Your logo, colors, portal address and email sender on every screen and message your clients get' },
  ],
};

export function SettingsHubPage() {
  const { agencyTenantId } = useAgencyWorkspace();
  const tiles = agencyTenantId ? [AGENCY_TILES, ...SETTINGS_TILES] : SETTINGS_TILES;
  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <section className="rounded-lg border bg-white p-5">
        {/* Named as the Account menu row that opens it (D-PBP-S6-ASKIDA-ALLSETTINGS, 29 Nov 2026). */}
        <h1 className="text-2xl font-semibold">All settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage your business profile, integrations, billing, and per-product config. Open any tile to edit.
        </p>
      </section>

      {tiles.map((g) => (
        <section key={g.group} className="space-y-2">
          <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{g.group}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="block rounded-lg border bg-white p-4 transition-colors hover:border-gray-400 hover:bg-gray-50"
              >
                <div className="text-sm font-semibold text-gray-900">{item.label}</div>
                <div className="mt-1 text-xs text-gray-500">{item.description}</div>
              </Link>
            ))}
          </div>
        </section>
      ))}

      <p className="text-center text-xs text-gray-400">
        Prefer the old tabbed layout?{' '}
        <Link to="/app/settings/all" className="underline hover:text-gray-600">
          Open Full settings
        </Link>
      </p>
    </div>
  );
}
