import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useArionContext } from '../useArionContext';
import { IadmModal } from '../../components/IadmModal';
import { useFeatureGate } from '../../hooks/useFeatureGate';
import { brandColor } from "../../config/brand";
import { fillAgency } from "../../lib/agencyWords";

/* ── Lock SVG ── */
function LockIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 24" fill="none" style={{ color: '#64748B' }}>
      <rect x="1" y="10" width="18" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5 10V7a5 5 0 0110 0v3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

/* ── TierGate ──
 * 2026-10-11 (feature catalog): a section of an ARION page names its catalog
 * key and nothing else. platform-api decides it for the business
 * (features[key]); only a decided allowed:false blurs the section, and the
 * overlay says the catalog's `needs` ("ARION Pro"), the same words as the
 * menu lock and arion-api's refusal. Undecided opens (a page view is a read).
 * Until 11 Oct this compared the SITE's tier against a tier written here, and
 * a site with no tier read as Lite, which locked paying businesses out. */
export function TierGate({
  featureKey, featureName, children,
}: {
  /** The catalog key for this section (platform-api core.features). */
  featureKey: string;
  featureName: string;
  children: React.ReactNode;
}) {
  const gate = useFeatureGate();
  const navigate = useNavigate();
  if (!gate.locked(featureKey)) return <>{children}</>;
  const needs = gate.needs(featureKey);
  return (
    <div className="gated">
      <div className="gated-blur">{children}</div>
      <div className="gate-overlay">
        <LockIcon />
        <div className="gate-ttl">Not in your plan</div>
        <div className="gate-sub">{featureName} needs {needs}.</div>
        <button className="gate-btn" onClick={() => navigate('/app/services/arion_usage')}>Upgrade to {needs}</button>
      </div>
    </div>
  );
}

/* ── AddonUpsell ── */
export function AddonUpsell({
  title, description, price, planName, ctaText, ctaHref,
}: {
  title: string;
  description: string;
  price: string;
  planName: string;
  ctaText?: string;
  ctaHref?: string;
}) {
  const navigate = useNavigate();
  return (
    <div className="addon-banner">
      <div className="addon-body">
        <div className="addon-ttl">{title}</div>
        <div className="addon-desc">{description}</div>
      </div>
      <div className="addon-right">
        <div className="addon-price">{price}<span>/mo</span></div>
        <div className="addon-plan">{planName}</div>
        <button className="addon-cta" onClick={() => ctaHref && navigate(ctaHref)}>
          {ctaText || 'Activate SEO Tools \u2192'}
        </button>
      </div>
    </div>
  );
}

/* ── StatCard ── */
export function StatCard({ label, value, delta, deltaType, children }: {
  label: string;
  value?: string | number | null;
  delta?: string;
  deltaType?: 'positive' | 'negative' | 'neutral';
  children?: React.ReactNode;
}) {
  const cls = deltaType === 'negative' ? 'stat-delta neg' : deltaType === 'neutral' ? 'stat-delta neu' : 'stat-delta';
  return (
    <div className="stat-card">
      <div className="stat-lbl">{label}</div>
      {children ? children : <div className="stat-val">{value ?? '\u2014'}</div>}
      {delta && <div className={cls}>{delta}</div>}
    </div>
  );
}

/* ── MetricCard ── */
export function MetricCard({ label, value, delta, deltaType }: {
  label: string;
  value: string | number;
  delta?: string;
  deltaType?: 'positive' | 'neutral';
}) {
  return (
    <div className="mcard">
      <div className="mcard-lbl">{label}</div>
      <div className="mcard-val">{value}</div>
      {delta && <div className="mcard-delta" style={deltaType === 'neutral' ? { color: 'var(--text-muted)' } : undefined}>{delta}</div>}
    </div>
  );
}

/* ── HealthRow ── */
export function HealthRow({ status, label, value, valueStyle }: {
  status: 'ok' | 'warn' | 'err';
  label: string;
  value?: string;
  valueStyle?: React.CSSProperties;
}) {
  return (
    <div className="hrow">
      <div className={`hdot ${status}`} />
      <div className="hlbl">{label}</div>
      {value && <div className="hval" style={valueStyle}>{value}</div>}
    </div>
  );
}

/* ── AccessButton ── */
export function AccessButton({ variant, label, icon, onClick, href }: {
  variant: 'outline' | 'sky' | 'dark';
  label: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  href?: string;
}) {
  const cls = `abtn abtn-${variant}`;
  if (href) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{icon}{label}</a>;
  }
  return <button className={cls} onClick={onClick}>{icon}{label}</button>;
}

/* ── PlatformTabs ── */
export function PlatformTabs({ tabs, active, onChange }: {
  tabs: Array<{ key: string; label: string }>;
  active: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="ptabs">
      {tabs.map(t => (
        <button key={t.key} className={`ptab${active === t.key ? ' active' : ''}`} onClick={() => onChange(t.key)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

/* ── InfoCard ── */
export function InfoCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="info-card">
      <div className="info-ttl">{title}</div>
      <div className="info-body">{children}</div>
    </div>
  );
}

/* ── WarnNotice ── */
export function WarnNotice({ children }: { children: React.ReactNode }) {
  return <div className="warn-notice">{children}</div>;
}

/* ── Card ── */
export function Card({ title, subtitle, action, children, className, style }: {
  title?: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div className={`card${className ? ` ${className}` : ''}`} style={style}>
      {(title || action) && (
        <div className="card-hdr">
          <div>
            {title && <div className="card-ttl">{title}</div>}
            {subtitle && <div className="card-sub">{subtitle}</div>}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

/* ── MiniBarChart ── */
export function MiniBarChart({ values, height }: { values: number[]; height?: number }) {
  const max = Math.max(...values, 1);
  return (
    <div className="bars" style={height ? { height } : undefined}>
      {values.map((v, i) => (
        <div key={i} className={`bar${v >= max * 0.8 ? ' hi' : ''}`} style={{ height: `${(v / max) * 100}%` }} />
      ))}
    </div>
  );
}

/* ── Loading / Error / Empty ── */
/** How long a Loading line waits before it offers Try again (Codex phone r8, 9 Dec 2026: a switched site sat on Loading forever). */
export const LOADING_GIVE_UP_MS = 10000;

export function Loading({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  const [late, setLate] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLate(true), LOADING_GIVE_UP_MS); return () => clearTimeout(t); }, []);
  if (late) {
    return (
      <div style={{ padding: 24, color: 'var(--text-muted)' }} data-loading-gave-up>
        <div>Couldn't load this.</div>
        <button type="button" onClick={() => { setLate(false); if (onRetry) onRetry(); else window.location.reload(); }}
          style={{ marginTop: 8, minHeight: 44, padding: '0 16px', borderRadius: 8, border: '1px solid #D1D5DB', background: '#fff', fontWeight: 600, cursor: 'pointer' }}>Try again</button>
      </div>
    );
  }
  return <div style={{ padding: 24, color: 'var(--text-muted)' }}>{message || 'Loading...'}</div>;
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div style={{ background: 'rgba(220,38,38,0.06)', border: '1px solid rgba(220,38,38,0.25)', borderRadius: 9, padding: '12px 14px', marginBottom: 12, color: '#dc2626', fontSize: 12 }}>
      {message}
    </div>
  );
}

export function EmptyPanel({ message }: { message: string }) {
  return <div style={{ padding: '16px 0', color: 'var(--text-muted)', fontSize: 12 }}>{message}</div>;
}

/* ── Score Circle ── */
export function ScoreCircle({ score, label }: { score: number | null; label?: string }) {
  if (score == null) return <div className="score-circle" style={{ color: 'var(--text-muted)', borderColor: '#E5E7EB' }}>--</div>;
  const cls = score >= 90 ? 'good' : score >= 50 ? 'average' : 'poor';
  return (
    <div style={{ textAlign: 'center' }}>
      <div className={`score-circle ${cls}`}>{score}</div>
      {label && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>}
    </div>
  );
}

/* ── Status Pill ── */
export function StatusPill({ status, label }: { status: 'active' | 'warning' | 'error' | 'info'; label: string }) {
  return <span className={`status-pill ${status}`}>{label}</span>;
}

/* ── Quick Link Card ── */
export function QuickLink({ to, icon, label, sublabel, color }: {
  to: string;
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  color?: string;
}) {
  const navigate = useNavigate();
  const isExternal = to.startsWith('http');
  const handleClick = () => { isExternal ? window.open(to, '_blank') : navigate(to); };
  return (
    <div className="quick-link" onClick={handleClick}>
      <div className="quick-link-icon" style={{ background: color || 'var(--arion-sky-tint)', color: color ? '#fff' : 'var(--arion-sky)' }}>
        {icon}
      </div>
      <div>
        <div className="quick-link-text">{label}</div>
        {sublabel && <div className="quick-link-sub">{sublabel}</div>}
      </div>
    </div>
  );
}

/* ── Sidebar Info Card ── */
export function SidebarCard({ label, value, valueClass }: { label: string; value: string; valueClass?: 'success' | 'warning' }) {
  return (
    <div className="sidebar-card">
      <span className="sidebar-card-label">{label}</span>
      <span className={`sidebar-card-value${valueClass ? ` ${valueClass}` : ''}`}>{value}</span>
    </div>
  );
}

/* ── ConsultingUpsell ── */
// The headline and subtext name the agency as {agency} (defect 13 Nov 2026:
// they said "IA" from code on 42 cards); fillAgency puts the agency's own name
// in, from the same identity read as the button, or "your service provider".

/** The words on the card's button and the dialog's title: the agency's own name, never a hardcoded one. PURE. */
export function talkToWords(agencyName: string | null | undefined): string {
  const n = String(agencyName || '').trim();
  return n ? `Talk to ${n}` : 'Talk to your service provider';
}

// The agency's name is read once per page load (the business identity chain,
// arion-api GET /arion/agency/identity) and shared by every card on the page.
let agencyNamePromise: Promise<string | null> | null = null;
function agencyNameOnce(read: () => Promise<{ name: string | null } | null>): Promise<string | null> {
  if (!agencyNamePromise) {
    agencyNamePromise = read().then((r) => (r && typeof r.name === 'string' && r.name.trim() ? r.name.trim() : null)).catch(() => null);
  }
  return agencyNamePromise;
}
/** Test seam: forget the read, so the next card asks again. */
export function resetAgencyNameForTests() { agencyNamePromise = null; }

/**
 * The provider-request action on its own: the "Talk to {agency}" button, and the dialog it opens that sends the IT & Hosting
 * (or any) inquiry to the agency. ConsultingUpsell's button, reused beside a disabled Publish (Codex 9 Dec 2026 r3: Website
 * Studio's Publish said "No host yet" with no step beside it). `className` / `style` dress the button for where it sits.
 */
export function ConsultingAsk({ serviceType, triggerPage, className = 'upsell-btn', style, testId, floating = false }: {
  serviceType: string; triggerPage: string; className?: string; style?: React.CSSProperties; testId?: string;
  /** Draw the dialog over the page with its own styles (a studio's bar has no ARION page styles around it). */
  floating?: boolean;
}) {
  const { selectedSite, arionApi } = useArionContext();
  const [sent, setSent] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [desc, setDesc] = React.useState('');
  const [agencyName, setAgencyName] = React.useState<string | null>(null);
  React.useEffect(() => {
    let alive = true;
    agencyNameOnce(() => arionApi.getAgencyIdentity()).then((n) => { if (alive) setAgencyName(n); });
    return () => { alive = false; };
  }, [arionApi]);
  const talkTo = talkToWords(agencyName);
  const wrap = (node: React.ReactNode) => (floating ? createPortal(node, document.body) : node);

  const submit = async () => {
    if (!selectedSite) return;
    await arionApi.submitConsultingInquiry(selectedSite.siteId, serviceType, desc, triggerPage);
    setSent(true); setOpen(false);
  };

  return (
    <>
      {sent ? <span data-testid={testId ? `${testId}-sent` : undefined} style={{ color: '#27AE60', fontSize: 11, whiteSpace: 'nowrap' }}>Request sent &#10003;</span> :
        <button type="button" className={className} style={style} data-testid={testId} onClick={() => setOpen(true)}>{talkTo} &rarr;</button>}
      {open && wrap((
        <div className="modal-overlay" style={floating ? { position: 'fixed', inset: 0, zIndex: 1400, background: 'rgba(15,31,42,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 } : undefined} onClick={() => setOpen(false)}>
          <div className="modal" role={floating ? 'dialog' : undefined} aria-label={floating ? talkTo : undefined} style={floating ? { background: '#fff', color: '#0F1F2A', borderRadius: 12, padding: 20, width: 420, maxWidth: '100%', boxShadow: '0 12px 40px rgba(0,0,0,.3)' } : undefined} onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: '0 0 12px', fontSize: 16 }}>{talkTo}</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '8px 0' }}>Service: <strong>{serviceType}</strong></p>
            <textarea placeholder="Describe what you need..." value={desc} onChange={e => setDesc(e.target.value)} rows={4} style={{ width: '100%', marginBottom: 12, padding: 8, borderRadius: 6, border: '1px solid #ddd', fontSize: 12 }} />
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn" onClick={() => setOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={submit}>Send Request</button>
            </div>
          </div>
        </div>
      ))}
    </>
  );
}

export function ConsultingUpsell({ headline, subtext, serviceType, triggerPage }: {
  headline: string; subtext: string; serviceType: string; triggerPage: string;
}) {
  const { arionApi } = useArionContext();
  const [agencyName, setAgencyName] = React.useState<string | null>(null);
  React.useEffect(() => {
    let alive = true;
    agencyNameOnce(() => arionApi.getAgencyIdentity()).then((n) => { if (alive) setAgencyName(n); });
    return () => { alive = false; };
  }, [arionApi]);

  return (
    <div className="upsell-card">
      <div className="upsell-icon">
        <svg viewBox="0 0 18 18" fill="none" width="18" height="18"><path d="M9 2L16 6V12L9 16L2 12V6L9 2Z" stroke={brandColor("#EF6C33")} strokeWidth="1.4" fill="none"/></svg>
      </div>
      <div className="upsell-body">
        <div className="upsell-t">{fillAgency(headline, agencyName)}</div>
        <div className="upsell-s">{fillAgency(subtext, agencyName)}</div>
      </div>
      <ConsultingAsk serviceType={serviceType} triggerPage={triggerPage} className="upsell-btn" />
    </div>
  );
}

/**
 * DetailsModal — F-103.
 *
 * Was the bespoke ARION drill-down overlay (white header, muted blue-gray
 * "Content SEO" / "Security" eyebrow). Founder edict 2026-05-28: every
 * product's modals share the same chrome — ink-gradient header, fixed
 * canvas, platform-color accent, Core Blue primary button. See
 * IadmModal docblock for the full spec.
 *
 * Rather than touch the 8 ARION pages that use this, DetailsModal becomes
 * a thin shim over IadmModal with product="arion". Every consumer auto-
 * inherits the standard chrome in one commit.
 *
 * F-107 — every DetailsModal renders at the standard "report" canvas
 * (1400 × 90vh). ARION drilldowns are reports — KPI tiles, tables, tabs,
 * charts. The legacy `width` prop is preserved for back-compat but no longer
 * changes dimensions. New code should call IadmModal directly with one of
 * the semantic sizes (nav / info / report / confirm).
 */
export function DetailsModal({
  open, onClose, eyebrow, title, children, width: _width = 1200,
}: {
  open: boolean;
  onClose: () => void;
  eyebrow?: string;
  title: string;
  children: React.ReactNode;
  width?: number;
}) {
  return (
    <IadmModal
      open={open}
      onClose={onClose}
      product="arion"
      eyebrow={eyebrow ?? "ARION"}
      title={title}
      size="report"
    >
      {/* Preserve the old DetailsModal body padding so existing ARION
          drill-down content lays out identically inside the new chrome. */}
      <div style={{ padding: '16px 24px 24px' }}>{children}</div>
    </IadmModal>
  );
}

/**
 * HealthScoreRing — composite 0-100 ring gauge, color-banded by score.
 * Shows big number centered plus an inline 3-sentence context paragraph
 * to the right of the ring. Used on Website Overview.
 */
export function HealthScoreRing({
  score, label, size = 160, children,
}: {
  score: number | null;
  label: string;
  size?: number;
  children?: React.ReactNode;
}) {
  const s = typeof score === 'number' ? Math.max(0, Math.min(100, score)) : null;
  const color = s == null ? '#94A3B8' : s >= 80 ? '#1D9E75' : s >= 50 ? '#D97706' : '#D85A30';
  const C = 2 * Math.PI * (size / 2 - 10);
  const offset = s == null ? C : C - (s / 100) * C;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
      <div style={{ width: size, height: size, position: 'relative', flexShrink: 0 }}>
        <svg width={size} height={size}>
          <circle cx={size / 2} cy={size / 2} r={size / 2 - 10} stroke="#E5EEF2" strokeWidth={10} fill="none" />
          <circle
            cx={size / 2} cy={size / 2} r={size / 2 - 10}
            stroke={color} strokeWidth={10} fill="none"
            strokeDasharray={C}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: size / 3.5, fontWeight: 700, color, lineHeight: 1 }}>{s == null ? '—' : s}</div>
          <div style={{ fontSize: 10, color: '#5A7A8A', marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</div>
        </div>
      </div>
      {children && <div style={{ flex: 1, fontSize: 12, lineHeight: 1.6, color: '#0B1C24' }}>{children}</div>}
    </div>
  );
}

/**
 * MiniGauge — small radial percentage for Shield Security-style dual scores.
 */
export function MiniGauge({
  score, label, size = 100,
}: {
  score: number | null;
  label: string;
  size?: number;
}) {
  const s = typeof score === 'number' ? Math.max(0, Math.min(100, score)) : null;
  const color = s == null ? '#94A3B8' : s >= 80 ? '#1D9E75' : s >= 50 ? '#D97706' : '#D85A30';
  const C = 2 * Math.PI * (size / 2 - 8);
  const offset = s == null ? C : C - (s / 100) * C;
  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ width: size, height: size, position: 'relative', margin: '0 auto' }}>
        <svg width={size} height={size}>
          <circle cx={size / 2} cy={size / 2} r={size / 2 - 8} stroke="#E5EEF2" strokeWidth={8} fill="none" />
          <circle
            cx={size / 2} cy={size / 2} r={size / 2 - 8}
            stroke={color} strokeWidth={8} fill="none"
            strokeDasharray={C}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size / 4, fontWeight: 700, color }}>
          {s == null ? '—' : `${s}%`}
        </div>
      </div>
      <div style={{ fontSize: 11, color: '#5A7A8A', marginTop: 4 }}>{label}</div>
    </div>
  );
}
