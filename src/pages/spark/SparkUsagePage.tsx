import { useEffect, useMemo, useState } from "react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useAppState } from "../../app/AppState";
import { isPlatformOwner } from "../../lib/currentPlan";
import { changePlan } from "../../lib/billingApi";
import { fetchSignupCatalog, type SignupCatalog } from "../../lib/signupCheckout";
import { useAccessToken } from "../../auth/useAccessToken";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { PendingChangeBanner } from "../../components/PendingChangeBanner";
import { CheckoutResultFlash } from "../../components/CheckoutResultFlash";
import {
  Mail, MessageSquare, Users, Target, Check, AlertCircle, ChevronDown, ChevronUp,
} from "lucide-react";
import { SparkPlanPicker } from "../../components/spark/SparkPlanPicker";
import {
  sparkTierPrice, sparkVolumeRows, type SparkPlanChoice, type SparkTierKey,
} from "../../lib/sparkPlans";
import { LEAD_GEN_TIERS, type LeadGenTier } from "../../lib/sparkLeadsTiers";
import { BRAND } from "../../config/brand";
import { SparkUsagePastPlan } from "../../components/spark/SparkUsagePastPlan";

interface UsageResponse {
  data: {
    tier: string;
    /** LUMEN GET /api/v1/usage: the SPARK plan (lite = Free) and the volume pack ("25k"). */
    plan?: string | null;
    volume_pack?: string | null;
    usage: { emails_sent: number; sms_sent: number; contacts_count: number; leads_issued: number };
    limits: { emails_per_month: number; sms_per_month: number; contacts_max: number };
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Pricing model: Free, or volume x feature tier (approved 12 Nov 2026,
// SCOPE_SPARK_PLANS_SIGNUP_2026-11-12). The volume slider sets contacts, emails
// and texts and their price; Standard / Pro / Business is a flat fee on top for
// features only. The ladder, the amounts and the prices come from the catalog
// (oliver-api GET /signup/catalog?product=spark) through lib/sparkPlans.ts, the
// same picker the sign-up SPARK step draws (components/spark/SparkPlanPicker).
// ─────────────────────────────────────────────────────────────────────────────

// ─ Feature gating data (from public pricing page) ────────────────────────────

interface TierFeature {
  label: string;
  desc?: string;
  std: boolean;
  pro: boolean;
  biz: boolean;
  ent?: boolean;
  status?: "built" | "scaffold" | "v2";
}

const TIER_FEATURES: { section: string; rows: TierFeature[] }[] = [
  {
    section: "Core CRM & Contacts",
    rows: [
      { label: "Full CRM", desc: "Contacts, profiles, activity history, tags, custom fields", std: true, pro: true, biz: true, ent: true, status: "built" },
      { label: "Static lists + basic segmentation", std: true, pro: true, biz: true, ent: true, status: "built" },
      { label: "Forms + UTM source tracking", std: true, pro: true, biz: true, ent: true, status: "built" },
      { label: "ARION form → SPARK auto-flow", desc: "Platform rule, not a tier: automatic (with auto-reply) whenever you own ARION + SPARK", std: true, pro: true, biz: true, ent: true, status: "built" },
      { label: "Dynamic + behavioral segmentation", std: false, pro: true, biz: true, ent: true, status: "scaffold" },
      { label: "OLIVER data in segments", desc: `Filter by job history, open invoices: unique to ${BRAND.platformShortName}`, std: false, pro: false, biz: true, ent: true, status: "scaffold" },
      { label: "Web + event tracking segments", std: false, pro: false, biz: true, ent: true, status: "v2" },
    ],
  },
  {
    section: "Email & SMS",
    rows: [
      { label: "Email campaigns + builder", std: true, pro: true, biz: true, ent: true, status: "built" },
      // SMS → Pro+ (Brandon 2026-08-21, FEATURE_TIER_MATRIX_FULL §11).
      { label: "SMS campaigns + 2-way inbox", std: false, pro: true, biz: true, ent: true, status: "built" },
      { label: "Transactional email", desc: "Automated OLIVER job confirmations, ARION receipts, reminders", std: true, pro: true, biz: true, ent: true, status: "scaffold" },
      { label: "A/B testing", std: false, pro: true, biz: true, ent: true, status: "v2" },
      { label: "AI content + subject line suggestions", std: false, pro: true, biz: true, ent: true, status: "v2" },
      { label: "STELLA-Powered Send Intelligence", std: false, pro: true, biz: true, ent: true, status: "v2" },
      { label: "Ecommerce automation", std: false, pro: false, biz: true, ent: true, status: "v2" },
    ],
  },
  {
    section: "Automations & Journeys",
    rows: [
      { label: "Basic automation: form triggers", std: true, pro: true, biz: true, ent: true, status: "scaffold" },
      { label: "Visual journey builder", std: false, pro: true, biz: true, ent: true, status: "v2" },
      { label: "Landing pages + popups", std: false, pro: true, biz: true, ent: true, status: "built" },
      { label: "Sales Pipeline via OLIVER Workflows", std: false, pro: true, biz: true, ent: true, status: "built" },
      { label: "Advanced routing rules", std: false, pro: false, biz: true, ent: true, status: "v2" },
      { label: "Approval workflows", std: false, pro: false, biz: true, ent: true, status: "v2" },
      { label: "Rules-based lead scoring", std: false, pro: false, biz: true, ent: true, status: "scaffold" },
    ],
  },
  {
    section: "Reporting & Analytics",
    rows: [
      { label: "Campaign performance reports", std: true, pro: true, biz: true, ent: true, status: "built" },
      { label: "Lead source attribution", std: true, pro: true, biz: true, ent: true, status: "built" },
      { label: "Deliverability dashboard", std: false, pro: true, biz: true, ent: true, status: "v2" },
      { label: "Automation performance reporting", std: false, pro: true, biz: true, ent: true, status: "v2" },
      { label: "Ad audience sync (Google/Meta)", std: false, pro: false, biz: true, ent: true, status: "v2" },
      { label: "Multi-touch revenue attribution", std: false, pro: false, biz: true, ent: true, status: "scaffold" },
      { label: "Custom reporting + scheduled exports", std: false, pro: false, biz: true, ent: true, status: "v2" },
    ],
  },
  {
    section: "Team & Admin",
    rows: [
      { label: "User seats", desc: "Standard: 1 · Pro: 3 · Business: 5 · Enterprise: ∞", std: true, pro: true, biz: true, ent: true, status: "scaffold" },
      { label: "Sender domain setup (SPF/DKIM)", std: true, pro: true, biz: true, ent: true, status: "v2" },
      { label: "Roles + permissions", std: false, pro: false, biz: true, ent: true, status: "scaffold" },
      { label: "Custom branded emails + domain", std: false, pro: false, biz: true, ent: true, status: "v2" },
      { label: "SSO / SAML", std: false, pro: false, biz: false, ent: true, status: "v2" },
      { label: "Dedicated IP for email sending", std: false, pro: false, biz: false, ent: true, status: "v2" },
      { label: "Audit logs + custom SLA", std: false, pro: false, biz: false, ent: true, status: "v2" },
    ],
  },
];

// ─ Lead Gen tier data: lib/sparkLeadsTiers.ts (one copy, shared with the sign-up Leads cards) ─

// ─ Page ──────────────────────────────────────────────────────────────────────

export function SparkUsagePage() {
  const { get, post, ready } = useSparkApi();
  const { getToken } = useAccessToken();
  const [acting, setActing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [usage, setUsage] = useState<UsageResponse["data"] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);

  // The picker's choice (Free, or volume + tier). Starts on what the business has now.
  const [choice, setChoice] = useState<SparkPlanChoice>({ free: false, volume: "5k", tier: "standard" });
  const [leadGenTier, setLeadGenTier] = useState<LeadGenTier["key"] | null>(null);
  const [leadExtras, setLeadExtras] = useState<Record<LeadGenTier["key"], number>>({
    essentials: 0, growth: 0, authority: 0,
  });
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [showFullFeatures, setShowFullFeatures] = useState(false);

  // Stripe-backed catalog (public endpoint, no auth) — drives the volume
  // ladder + feature add-on prices. Null until it arrives / if it fails, in
  // which case the static fallback tables render.
  const [catalog, setCatalog] = useState<SignupCatalog | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetchSignupCatalog("spark", "monthly")
      .then((c) => { if (!cancelled) setCatalog(c); })
      .catch((e) => { console.error("[SparkUsagePage] catalog unavailable: showing fallback prices", e); });
    return () => { cancelled = true; };
  }, []);
  const volumeRows = useMemo(() => sparkVolumeRows(catalog), [catalog]);

  // Founder/platform-owner = always the top of SPARK (max volume + Business
  // feature tier + Authority Lead Gen), full access, never charged. Everyone
  // else shows their real current tier.
  const { activeTenantId } = useAppState();
  const owner = isPlatformOwner(activeTenantId);
  // What the business has now (LUMEN /api/v1/usage: plan + volume_pack; the older
  // answer carried only `tier`). Free = plan "lite".
  const usagePlan = String(usage?.plan || "").toLowerCase();
  const currentFree = !owner && usagePlan === "lite";
  const currentTier: SparkTierKey = owner
    ? "business"
    : (["standard", "pro", "business"].includes(usagePlan) ? usagePlan as SparkTierKey
      : (usage?.tier === "pro" || usage?.tier === "business" ? usage.tier : "standard"));
  const currentVolume: string | null = owner
    ? (volumeRows[volumeRows.length - 1]?.key || null)
    : (usage?.volume_pack || (volumeRows.some((r) => r.key === usage?.tier) ? usage?.tier || null : null));
  const currentMonthly: number | null = (() => {
    if (currentFree) return 0;
    const v = volumeRows.find((r) => r.key === currentVolume);
    const t = sparkTierPrice(catalog, currentTier, "monthly");
    return v && t != null ? v.monthly + t : null;
  })();
  const current = usage || owner
    ? { free: currentFree, volume: currentVolume, tier: currentFree ? null : currentTier, monthly: currentMonthly }
    : null;
  const currentLeadGen: LeadGenTier["key"] | null = owner ? "authority" : null;

  // ─ Derived ───────────────────────────────────────────────────────────────
  const lgTierObj = leadGenTier ? LEAD_GEN_TIERS.find(t => t.key === leadGenTier) : null;
  const lgExtras = lgTierObj ? leadExtras[lgTierObj.key] : 0;
  const lgExtrasCost = lgTierObj ? lgExtras * lgTierObj.overage : 0;
  // The Lead Gen card picked, as one line of the plan total. Lead Gen prices
  // follow the same 10% yearly discount as the rest of SPARK; per-lead extras
  // are an a la carte usage charge and are not discounted. Moving to Free does
  // not change Leads, so the line is left out of a Free total.
  const leadsExtra = lgTierObj && !choice.free ? {
    label: `${lgTierObj.name} (${lgTierObj.leadsIncluded + lgExtras} leads)`,
    monthly: lgTierObj.price + lgExtrasCost,
    annual: (+(lgTierObj.price * 0.9).toFixed(2) + lgExtrasCost) * 12,
  } : null;
  const sameAsNow = !!current && (choice.free
    ? current.free
    : (!current.free && current.volume === choice.volume && current.tier === choice.tier && billingCycle === "monthly" && !lgTierObj));

  // ─ Load ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      setLoading(true); setError(null);
      try {
        const raw = await get<UsageResponse>("/api/v1/usage");
        if (!cancelled) {
          setUsage(raw.data || null);
          const d = raw.data;
          const plan = String(d?.plan || "").toLowerCase();
          if (isPlatformOwner(activeTenantId)) {
            // Founder: max everything (the last volume stop, Business, Authority Lead Gen).
            setChoice({ free: false, volume: "500k", tier: "business" });
            setLeadGenTier("authority");
          } else if (plan === "lite") {
            setChoice((c) => ({ ...c, free: true }));
          } else {
            const t = (["standard", "pro", "business"].includes(plan) ? plan
              : (d?.tier === "pro" || d?.tier === "business" ? d.tier : "standard")) as SparkTierKey;
            setChoice({ free: false, volume: d?.volume_pack || "5k", tier: t });
          }
        }
      } catch (err) { if (!cancelled) setError(err); }
      finally { if (!cancelled) setLoading(false); }
    })();
    return () => { cancelled = true; };
  }, [get, ready]);

  // ─ Current usage bars ────────────────────────────────────────────────────
  const bars = useMemo(() => usage ? [
    { label: "Emails sent", used: usage.usage.emails_sent, limit: usage.limits.emails_per_month, icon: Mail },
    { label: "SMS sent", used: usage.usage.sms_sent, limit: usage.limits.sms_per_month, icon: MessageSquare },
    { label: "Contacts", used: usage.usage.contacts_count, limit: usage.limits.contacts_max, icon: Users },
    { label: "Leads issued", used: usage.usage.leads_issued, limit: 50, icon: Target },
  ] : [], [usage]);

  function pct(used: number, limit: number) {
    return limit === 0 ? 0 : Math.min(100, Math.round((used / limit) * 100));
  }

  // ─ Render ────────────────────────────────────────────────────────────────
  return (
    <SparkPageShell
      title="Plan & Pricing"
      subtitle="Your SPARK plan: start free, or pick how much you send and the features you want. Add Lead Gen below. Current usage is at the top; full usage is on the Usage page."
      help={
        <>
          <strong className="block mb-1">How pricing works:</strong>
          <strong>Free</strong> is $0 with no card: 500 contacts and 1,000 emails a month, no texts and no inbox. Replies go straight to your own email.
          <br /><br />
          On a paid plan, the <strong>slider</strong> sets how much you send: your emails, contacts and texts a month, and the price.
          <br /><br />
          The <strong>features</strong> are a flat fee on top: Standard is included, Pro adds texting, segments, landing pages, the full journey builder and the sales pipeline, and Business adds the 360 view, approvals, attribution and more than one location.
          <br /><br />
          <strong>Lead Generation</strong> is a separate add-on: three packages (Essentials / Growth / Authority), each with its own monthly leads and extras.
          <br /><br />
          Yearly billing saves 10%.
        </>
      }
      loading={loading}
      error={error}
    >
      <PendingChangeBanner getToken={getToken} tenantId={activeTenantId} product="spark" />
      <CheckoutResultFlash product="SPARK" />
      {/* CURRENT USAGE STRIP */}
      {usage && (
        <div className="spark-mini-card mb-4">
          <div className="spark-mini-card-header">
            <span className="spark-mini-card-title">This month's usage</span>
            <span className="text-xs text-slate-500">Resets on the 1st</span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {bars.map(b => {
              const p = pct(b.used, b.limit);
              const color = p >= 90 ? "bg-rose-500" : p >= 70 ? "bg-amber-500" : "bg-emerald-500";
              const Icon = b.icon;
              return (
                <div key={b.label} className="border border-slate-200 rounded-md p-3 bg-white">
                  <div className="flex items-center gap-2 mb-1">
                    <Icon className="h-3.5 w-3.5 text-slate-500" />
                    <span className="text-xs uppercase font-semibold text-slate-600">{b.label}</span>
                  </div>
                  <div className="text-lg font-bold text-slate-900">
                    {b.used.toLocaleString()} <span className="text-xs font-normal text-slate-400">/ {b.limit.toLocaleString()}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className={`h-full ${color} transition-all`} style={{ width: `${p}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Usage past the plan this month (item 3.8, MOCKUP_ADDON_PURCHASE section 5): the bill's own lines. */}
      {usage && !owner && <SparkUsagePastPlan />}

      {/* ── YOUR SPARK PLAN: the approved picker (12 Nov 2026), shared with sign-up ── */}
      <div className="spark-mini-card mb-4" data-spark-manage-plan>
        <SparkPlanPicker
          catalog={catalog}
          cycle={billingCycle}
          onCycleChange={setBillingCycle}
          choice={choice}
          onChoiceChange={setChoice}
          current={current}
          title="Your SPARK plan"
          sub={current?.free
            ? "You're on SPARK Free. Move the slider and pick the features to see a paid plan's price."
            : current?.volume
              ? `${current.volume} volume with ${current.tier ? current.tier[0].toUpperCase() + current.tier.slice(1) : "Standard"} features. Move the slider for more or less sending, or change the features.`
              : "Move the slider for more or less sending, or change the features."}
          extra={leadsExtra}
        />
        <div className="mt-3 flex flex-col items-center gap-1.5">
          <button
            type="button"
            data-spark-save
            disabled={acting || owner || sameAsNow}
            onClick={async () => {
              if (!activeTenantId) return;
              setActing(true); setMsg(null);
              try {
                const tk = await getToken();
                const body = choice.free
                  ? { product: "spark" as const, billing_cycle: billingCycle, plan: "lite" }
                  : (() => {
                    const includedMap: Record<string, number> = { essentials: 50, growth: 100, authority: 150 };
                    const leadsKey = lgTierObj?.key || null;
                    const leadsSelected = leadsKey ? (includedMap[leadsKey] ?? 0) + (lgExtras || 0) : undefined;
                    return {
                      product: "spark" as const, billing_cycle: billingCycle,
                      volume: choice.volume,
                      featureAddon: choice.tier !== "standard" ? choice.tier : null,
                      leads: leadsKey, leadsSelected,
                    };
                  })();
                const r = await changePlan({ token: tk.accessToken, tenantId: activeTenantId, body });
                if (r.mode === "checkout" && r.url) { window.location.href = r.url; return; }
                // Buying Leads starts the cold email sender's setup (Brandon 17 Nov 2026, approved
                // Q4 of SCOPE_COLD_SENDER_DO_IT_IN_THE_PORTAL): the plan change went through with a
                // Leads package on it, so the server is asked to start. It reads the plan itself and
                // does nothing when a sending domain exists or the owner picks their own. A failure
                // here never hides the plan change: the Senders card still offers "OK, set up".
                if (!choice.free && lgTierObj?.key) {
                  try { await post("/api/v1/sending-domain/start", {}); } catch { /* the card still offers the setup */ }
                }
                setMsg(r.message || "Done.");
              } catch (e) {
                setMsg(e instanceof Error ? e.message : "Could not process the change.");
              } finally { setActing(false); }
            }}
            className={`px-6 py-2.5 rounded-md font-semibold transition ${(acting || owner || sameAsNow) ? "bg-slate-200 text-slate-500 cursor-default" : "bg-[#EF6C33] hover:bg-[#d75a25] text-white"}`}
          >
            {owner ? "Platform account: included"
              : acting ? "Working…"
              : sameAsNow ? "No change"
              : choice.free ? "Move to Free"
              : current?.free ? "Upgrade"
              : "Save change"}
          </button>
          {msg && <div className="text-xs text-emerald-700 text-center" data-spark-save-message>{msg}</div>}
          <p className="text-xs text-slate-500 text-center">{choice.free
            ? "No card needed. Your contacts stay; Leads are not changed."
            : "You'll see the exact amount before it is charged."}</p>
          <p className="text-[10px] text-slate-400 text-center">Cancel or downgrade anytime · No long-term contract · No setup fee</p>
          <button onClick={() => setShowFullFeatures(s => !s)} className="mt-1 text-xs text-[#EF6C33] font-medium flex items-center gap-1 hover:underline">
            {showFullFeatures ? "Hide full comparison" : "See full feature comparison"}
            {showFullFeatures ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>
        {showFullFeatures && <FullFeatureTable />}
      </div>

      {/* ── LEAD GENERATION ADD-ON (3 cards, SPARK-branded) ────────────────── */}
      <div className="mt-8 mb-4">
        <div className="flex items-baseline justify-between mb-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              Lead Generation add-on
              <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">Separate subscription</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">Verified B2B leads: research, scoring, and enrichment delivered to your inbox. Available at any base tier; no free leads included with Standard/Pro/Business.</p>
          </div>
          {leadGenTier && (
            <button onClick={() => setLeadGenTier(null)} className="text-xs text-slate-500 hover:text-slate-700 underline">
              Remove
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {LEAD_GEN_TIERS.map(lt => (
            <LeadGenCard
              key={lt.key}
              tier={lt}
              active={leadGenTier === lt.key}
              current={currentLeadGen === lt.key}
              extras={leadExtras[lt.key]}
              onActivate={() => setLeadGenTier(lt.key)}
              onExtrasChange={(n) => setLeadExtras(e => ({ ...e, [lt.key]: n }))}
            />
          ))}
        </div>

        <div className="mt-3 text-xs text-slate-500">
          <strong className="text-slate-700">One-time runs:</strong> $1.75/lead: no subscription needed for ad-hoc research. <a href="mailto:support@iadm.io" className="text-[#EF6C33] hover:underline">Talk to {BRAND.platformName}</a>
        </div>
      </div>

      {/* F-106 — Cross-product cross-link back to the unified hub.
          From here you can see every product's status + manage all billing
          (cancel, payment method updates, invoice history via Stripe). */}
      <div className="spark-mini-card flex items-center justify-between gap-3">
        <div className="text-xs text-slate-600">
          <strong className="text-slate-900">Manage every {BRAND.platformShortName} platform in one place.</strong>
          {" "}See all your subscriptions, add ARION or OLIVER to your account, or update billing details.
        </div>
        <a href="/app/settings/plan-pricing" className="spark-btn spark-btn-sm spark-btn-secondary flex-shrink-0">
          Open Plan &amp; Pricing hub →
        </a>
      </div>
    </SparkPageShell>
  );
}

// ─ Sub-components ────────────────────────────────────────────────────────────

function FullFeatureTable() {
  return (
    <div className="mt-4 pt-4 border-t border-slate-200 overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-[10px] uppercase tracking-wide text-slate-500">
            <th className="text-left py-2 pr-3">Feature</th>
            <th className="text-center py-2 px-2 w-20">Standard</th>
            <th className="text-center py-2 px-2 w-20">Pro</th>
            <th className="text-center py-2 px-2 w-20">Business</th>
            <th className="text-center py-2 px-2 w-20">Enterprise</th>
          </tr>
        </thead>
        <tbody>
          {TIER_FEATURES.map(group => (
            <FeatureGroup key={group.section} group={group} />
          ))}
        </tbody>
      </table>
      <div className="mt-3 flex items-center gap-3 text-[10px] text-slate-500">
        <span className="flex items-center gap-1"><span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" /> Built</span>
        <span className="flex items-center gap-1"><span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-500" /> In development</span>
        <span className="flex items-center gap-1"><span className="inline-block h-1.5 w-1.5 rounded-full bg-slate-300" /> v2 roadmap</span>
      </div>
    </div>
  );
}

function FeatureGroup({ group }: { group: { section: string; rows: TierFeature[] } }) {
  return (
    <>
      <tr><td colSpan={5} className="pt-3 pb-1 font-semibold text-slate-700 text-[11px] uppercase tracking-wide">{group.section}</td></tr>
      {group.rows.map(r => (
        <tr key={r.label} className="border-t border-slate-100">
          <td className="py-2 pr-3">
            <div className="text-sm">{r.label} <StatusDot status={r.status} /></div>
            {r.desc && <div className="text-[10px] text-slate-500 mt-0.5">{r.desc}</div>}
          </td>
          <td className="text-center px-2">{cell(r.std)}</td>
          <td className="text-center px-2">{cell(r.pro)}</td>
          <td className="text-center px-2">{cell(r.biz)}</td>
          <td className="text-center px-2">{cell(r.ent ?? r.biz)}</td>
        </tr>
      ))}
    </>
  );
}

function cell(included: boolean) {
  return included
    ? <Check className="h-3.5 w-3.5 text-emerald-600 inline" />
    : <span className="text-slate-300">—</span>;
}
function StatusDot({ status }: { status?: "built" | "scaffold" | "v2" }) {
  if (!status) return null;
  const color = status === "built" ? "bg-emerald-500" : status === "scaffold" ? "bg-amber-500" : "bg-slate-300";
  return <span className={`inline-block h-1.5 w-1.5 rounded-full ${color} ml-1 align-middle`} />;
}

function LeadGenCard({ tier, active, extras, onActivate, onExtrasChange, current }: {
  tier: LeadGenTier; active: boolean; extras: number;
  onActivate: () => void; onExtrasChange: (n: number) => void; current?: boolean;
}) {
  return (
    <div className={`rounded-xl bg-[#0B1C24] text-white p-5 shadow-lg ring-1 transition-all ${
      active ? "ring-2 ring-[#EF6C33]" : "ring-white/10 hover:ring-white/20"
    }`}>
      {current && <div className="text-[9px] uppercase font-bold text-emerald-300 mb-1">✓ Current plan</div>}
      <div className="flex items-baseline justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-wider font-bold text-[#EF6C33]">{tier.name.split(" ")[1]}</div>
          <div className="text-lg font-bold mt-0.5">{tier.name}</div>
        </div>
        {tier.badge && (
          <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-full bg-[#EF6C33] text-white">{tier.badge}</span>
        )}
      </div>

      <div className="mt-3">
        <span className="text-3xl font-bold">${tier.price.toFixed(2)}</span>
        <span className="text-xs text-white/60 ml-1">/mo add-on</span>
        <div className="text-[10px] text-[#EF6C33] mt-0.5">Billed monthly</div>
      </div>

      <div className="mt-3 pb-3 border-b border-white/10">
        <div className="text-sm font-bold text-[#EF6C33]">{tier.leadsIncluded} verified B2B leads/mo included</div>
        <div className="text-[10px] text-white/60 mt-1">Extra leads: ${tier.overage.toFixed(2)}/lead</div>
        <div className="text-[10px] text-white/60">Monthly cap: {tier.leadsIncluded + tier.cap} leads</div>
      </div>

      {/* Extras slider */}
      <div className="mt-3 bg-white/5 border border-white/10 rounded-lg p-3">
        <div className="flex items-start justify-between mb-2">
          <span className="text-[10px] uppercase tracking-wider text-white/70">Extra leads</span>
          <div className="text-right">
            <div className="text-xs font-bold">
              +{extras} {extras === 1 ? "lead" : "leads"}
            </div>
            <div className="text-[10px] text-[#EF6C33] font-semibold mt-0.5">
              {extras === 0
                ? <span className="text-white/50 font-normal">No extras</span>
                : <>+${(extras * tier.overage).toFixed(2)} <span className="text-white/50 font-normal">(${tier.overage.toFixed(2)}/lead)</span></>
              }
            </div>
          </div>
        </div>
        <input
          type="range" min={0} max={tier.cap} step={5}
          value={extras}
          onChange={e => { onExtrasChange(Number(e.target.value)); if (!active) onActivate(); }}
          className="w-full accent-[#EF6C33]"
        />
        <div className="flex justify-between text-[9px] text-white/40 mt-1 font-mono">
          <span>+0</span>
          <span>+{tier.cap} (cap)</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onActivate}
        className={`mt-3 w-full py-2 rounded-md font-semibold text-sm transition ${
          active
            ? "bg-emerald-600 text-white"
            : tier.highlight
              ? "bg-[#EF6C33] hover:bg-[#d75a25] text-white"
              : "border border-white/30 hover:bg-white/10 text-white"
        }`}
      >
        {active ? "✓ Added to SPARK" : "Add to SPARK"}
      </button>

      {/* Feature checkmarks */}
      {tier.features.map(section => (
        <div key={section.section} className="mt-3">
          <div className="text-[10px] uppercase tracking-wider font-bold text-[#EF6C33] mb-1.5">{section.section}</div>
          <ul className="space-y-1">
            {section.items.map(item => (
              <li key={item} className="flex items-start gap-1.5 text-[11px] text-white/80">
                <Check className="h-3 w-3 text-[#EF6C33] mt-0.5 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default SparkUsagePage;
