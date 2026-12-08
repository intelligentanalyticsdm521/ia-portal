import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { canInstallNow, isStandalone, onInstallStateChange, promptInstall } from '../lib/pwaInstall';
import {
  User,
  Bell,
  LogOut,
  Building2,
  CreditCard,
  Users,
  Plug,
  ShieldCheck,
  DatabaseZap,
  ChevronRight,
  Palette,
  Sparkles,
  Mail, Gauge, MonitorSmartphone, DoorClosed, HeartHandshake, UserPlus, Repeat } from 'lucide-react';
import type { OtherSignIn } from '../auth/signIns';

/**
 * Several sign-ins in one browser (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08, screen 1): who is signed
 * in, the other sign-ins this browser knows (Switch), Add another sign-in, and Sign out of all. HeaderBar
 * fills it from useSignIns (auth/useSignIns.ts). Different businesses under ONE sign-in stay in the business
 * picker; this is only for different emails.
 */
export interface AccountMenuSignIns {
  /** The active sign-in's email. */
  email: string;
  /** Every other sign-in in this browser, most recently used first. */
  others: OtherSignIn[];
  onSwitch: (id: string) => void;
  onAdd: () => void;
  onSignOutAll: () => void;
}

/** The How To the install entry opens when the browser cannot install with one press. */
export const INSTALL_HOWTO_ROUTE = '/app/help/install-the-app';

/**
 * AccountMenu — the hamburger ☰ at the top right of every page.
 *
 * F-02 + F-86 (2026-05-28) — strict cross-product scope ONLY:
 *   - My account (Profile, Notification preferences)
 *   - Business settings (whole-org: profile, plan, team, integrations)
 *   - Platform (notification rules, security, data + privacy)
 *
 * Per-PRODUCT settings (OLIVER / ARION / SPARK / etc.) live behind the gear
 * icon in the IconRail, which now opens a dedicated cross-product Settings
 * SubNav with one collapsible group per product. (Previously the gear routed
 * to a per-product settings page; superseded by F-86.) The hamburger stays
 * strictly cross-product — never duplicate per-product config items here.
 */
export function AccountMenu({
  userLabel,
  userEmail,
  onSignOut,
  signIns,
}: {
  userLabel: string;
  userEmail?: string;
  /** Sign out of this sign-in (the active one only; the others in this browser stay). */
  onSignOut: () => void;
  signIns?: AccountMenuSignIns;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!open) return;
      const target = e.target as Node | null;
      if (target && rootRef.current && !rootRef.current.contains(target)) {
        setOpen(false);
      }
    }

    function onDocKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onDocKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onDocKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="iadm-btn-ghost flex min-h-[40px] items-center gap-2 max-desk:min-h-[44px] max-desk:min-w-[44px] max-desk:justify-center max-desk:px-1"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        data-tour="account-menu"
        aria-label={`Account: ${userLabel}`}
      >
        <span className="max-w-[14rem] truncate max-desk:hidden">{userLabel}</span>
        <span className="text-lg leading-none max-desk:hidden" aria-hidden="true">
          ☰
        </span>
        {/* Phone and tablet (mobile app scope): ONE menu icon on screen. The
            account menu is the person's initials, not a second ☰, below the
            desktop breakpoint (desk = 1181px, config/breakpoints.json). */}
        <span aria-hidden="true" className="hidden h-8 w-8 items-center justify-center rounded-full bg-white/15 text-xs font-bold text-white max-desk:flex">
          {initialsOf(userLabel)}
        </span>
      </button>

      {open ? (
        <div
          role="menu"
          aria-label="Account menu"
          data-tour="account-menu-list"
          className="absolute right-0 z-50 mt-2 max-h-[calc(100vh-6rem)] w-72 overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg"
        >
          {/* User header */}
          <div className="border-b border-gray-100 px-4 py-3">
            <div className="text-sm font-semibold text-gray-900">{userLabel}</div>
            {(signIns?.email || userEmail) && (
              <div className="mt-0.5 text-xs text-gray-500" data-testid="signed-in-as">
                Signed in as
                <span className="block break-all text-sm font-medium text-gray-900">{signIns?.email || userEmail}</span>
              </div>
            )}
          </div>

          {/* Several sign-ins (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08, screen 1): the other sign-ins in
              this browser, each with the business it last opened; Switch makes it the active one. */}
          {signIns && (
            <div className="border-t border-gray-100 pt-1.5 first:border-t-0 first:pt-0" data-tour="account-signins">
              <div className="px-3 pb-0.5 pt-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                Switch sign-in
              </div>
              <ul className="px-1.5 pb-1.5">
                {signIns.others.map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      role="menuitem"
                      data-signin-switch={o.email}
                      className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                      onClick={() => { close(); signIns.onSwitch(o.id); }}
                    >
                      <span className="text-gray-400"><Repeat className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block break-all">{o.email}</span>
                        {o.business && <small className="block text-xs text-gray-500">{o.business}</small>}
                      </span>
                      <span className="text-xs font-medium text-gray-500">Switch</span>
                    </button>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    role="menuitem"
                    data-signin-add="1"
                    className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                    onClick={() => { close(); signIns.onAdd(); }}
                  >
                    <span className="text-gray-400"><UserPlus className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      Add another sign-in
                      <small className="block text-xs text-gray-500">Opens Microsoft sign-in, asks which account</small>
                    </span>
                    <span className="text-gray-400" aria-hidden="true">+</span>
                  </button>
                </li>
              </ul>
            </div>
          )}

          {/* Personal */}
          <MenuSection label="My account">
            {/* 2026-09-01 — "Notification Preferences" was a SECOND entry pointing
                at the same /app/account route as the one above it, labelled for a
                Notifications tab that only ever listed alerts nobody sends. Both
                the tab and this duplicate are gone. */}
            <MenuItem to="/app/account" icon={<User className="h-4 w-4" />} label="Account Settings" onClick={close} />
            <MenuItem to="/app/settings/tutorials" icon={<Sparkles className="h-4 w-4" />} label="Tutorials" onClick={close} />
            <InstallAppItem label="Install the app" onDone={close} />
          </MenuSection>

          {/* Business — applies to whole organization */}
          <MenuSection label="Business settings">
            <MenuItem to="/app/settings/your-business" icon={<Building2 className="h-4 w-4" />} label="Your business" onClick={close} />
            <MenuItem to="/app/settings/business-profile" icon={<Building2 className="h-4 w-4" />} label="Business Profile" onClick={close} />
            <MenuItem to="/app/settings/brand-identity" icon={<Palette className="h-4 w-4" />} label="Brand Identity" onClick={close} />
            <MenuItem to="/app/settings/plan-pricing" icon={<CreditCard className="h-4 w-4" />} label="Plan & Pricing" onClick={close} />
            <MenuItem to="/app/settings/usage-plan" icon={<Gauge className="h-4 w-4" />} label="AI and agent usage" onClick={close} />
            <MenuItem to="/app/settings/team-members" icon={<Users className="h-4 w-4" />} label="Team Members" onClick={close} />
            <MenuItem to="/app/settings/integrations" icon={<Plug className="h-4 w-4" />} label="Connected Accounts" onClick={close} />
            <MenuItem to="/app/settings/sender-domain" icon={<Mail className="h-4 w-4" />} label="Email Sender Domain" onClick={close} />
            {/* 16 Nov 2026: IDA Learning, the one switch (on by default, opt out; Terms "IDA Learning"). */}
            <MenuItem to="/app/settings/ida-learning" icon={<HeartHandshake className="h-4 w-4" />} label="IDA Learning" onClick={close} />
            {/* D-MISSING-CLOSE-ACCOUNT (16 Nov 2026): self-serve Close account, last in the business's settings. */}
            <MenuItem to="/app/settings/close-account" icon={<DoorClosed className="h-4 w-4" />} label="Close account" onClick={close} />
          </MenuSection>

          {/* F-02 — REMOVED OLIVER settings block from hamburger. Per-product
              settings now live behind the gear icon in the IconRail (which
              routes to the active product's settings page). The hamburger is
              strictly cross-product scope. */}

          {/* Platform */}
          {/* 2026-09-01 — "Notification Rules" (/app/settings/notifications) and
              "Security & Compliance" (/app/settings/security) were removed here
              along with the pages behind them. Both were mockups: the five alerts
              Notification Rules toggled are not implemented anywhere and it saved
              to localStorage; Security & Compliance set a password policy and
              session timeout this app cannot enforce (sign-in lives with the
              identity provider) and claimed "Audit log is captured automatically"
              while platform.audit_log holds zero rows and lib/auditLog.js has no
              callers. Leaving the menu entries would have pointed at deleted
              routes — a dead-end menu is not an improvement on a fake page. */}
          <MenuSection label="Platform">
            <MenuItem to="/app/settings/data-privacy" icon={<DatabaseZap className="h-4 w-4" />} label="Data & Privacy" onClick={close} />
          </MenuSection>

          {/* All settings shortcut */}
          <ul className="px-1.5 pb-1.5">
            <li>
              <Link
                to="/app/settings"
                role="menuitem"
                onClick={close}
                className="flex items-center justify-between rounded-md px-3 py-2 text-xs font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              >
                <span>All settings</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            </li>
          </ul>

          {/* Divider */}
          <div className="border-t border-gray-100" aria-hidden="true" />

          {/* Sign out (several sign-ins, decision 3A): this sign-in only, or every sign-in in this browser. */}
          <div className="px-3 pb-0.5 pt-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
            Sign out
          </div>
          <ul className="p-1.5" data-tour="account-signout">
            <li>
              <button
                type="button"
                role="menuitem"
                data-signout="this"
                className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                onClick={() => {
                  close();
                  onSignOut();
                }}
              >
                <LogOut className="h-4 w-4" />
                <span className="min-w-0 flex-1">
                  Sign out of this sign-in
                  {(signIns?.email || userEmail) && (
                    <small className="block break-all text-xs text-gray-500">{signIns?.email || userEmail} only. Others stay.</small>
                  )}
                </span>
              </button>
            </li>
            {signIns && (
              <li>
                <button
                  type="button"
                  role="menuitem"
                  data-signout="all"
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  onClick={() => {
                    close();
                    signIns.onSignOutAll();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  <span className="min-w-0 flex-1">
                    Sign out of all
                    <small className="block text-xs text-gray-500">Removes every sign-in from this browser</small>
                  </span>
                </button>
              </li>
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/**
 * "Install the app" (IDA apps, SCOPE_IDA_APPS_DESKTOP_MOBILE_2026-11-10 desktop step 1, built
 * 11 Nov 2026): the Portal installed from the browser, in its own window with its own icon
 * (IDA's on the IDA address, IA's on the IA address: the manifest follows the address).
 *   Chrome / Edge that offer the install   the browser's own install window (beforeinstallprompt)
 *   any other browser (Safari, Firefox)    the How To "Install IDA on your phone or computer"
 *   already running as the installed app   nothing
 * A menu row, never a modal over the page.
 */
function InstallAppItem({ label, onDone }: { label: string; onDone: () => void }) {
  const navigate = useNavigate();
  const [installed] = useState(() => isStandalone());
  const [canInstall, setCanInstall] = useState(() => canInstallNow());
  useEffect(() => onInstallStateChange(() => setCanInstall(canInstallNow())), []);
  if (installed) return null;
  return (
    <li>
      <button
        type="button"
        role="menuitem"
        data-install-app={canInstall ? 'prompt' : 'howto'}
        data-tour="install-app"
        className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
        onClick={() => {
          onDone();
          if (canInstall) void promptInstall();
          else navigate(INSTALL_HOWTO_ROUTE);
        }}
      >
        <span className="text-gray-400"><MonitorSmartphone className="h-4 w-4" /></span>
        <span className="flex-1 truncate">{label}</span>
      </button>
    </li>
  );
}

function MenuSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-gray-100 pt-1.5 first:border-t-0 first:pt-0">
      <div className="px-3 pb-0.5 pt-1.5 text-[10px] font-semibold uppercase tracking-wide text-gray-400">
        {label}
      </div>
      <ul className="px-1.5 pb-1.5">{children}</ul>
    </div>
  );
}

function MenuItem({
  to,
  icon,
  label,
  onClick,
  pill,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  pill?: string;
}) {
  return (
    <li>
      <Link
        to={to}
        role="menuitem"
        className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
        onClick={onClick}
      >
        <span className="text-gray-400">{icon}</span>
        <span className="flex-1 truncate">{label}</span>
        {pill && (
          <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-800">
            {pill}
          </span>
        )}
      </Link>
    </li>
  );
}

/** "Avery Rasmussen" -> "AR"; an email or one word -> its first letter. */
function initialsOf(label: string): string {
  const words = label.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = words[0][0] || "";
  const last = words.length > 1 ? words[words.length - 1][0] || "" : "";
  return (first + last).toUpperCase();
}
