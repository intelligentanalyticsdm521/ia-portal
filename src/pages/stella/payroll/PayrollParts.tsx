// PayrollParts - the pieces every STELLA Payroll page shares (mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html,
// approved 7 Dec 2026): the footer line, the Get payroll help side panel (screen 18), the status pill, and the
// frame for a part that waits on money movement or filing. Check is dropped (decision D7): IDA AI provides payroll.
// STELLA Payroll plans (MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07, decision 8): Payroll questions go to Ask IDA first,
// then "Still stuck? Send it to IDA support" with the plan's reply time; the plan pill in each page's header.
import { type CSSProperties, type ReactNode } from "react";
import { useEffectiveTenantId } from "../../../lib/tenantContext";
import { useStellaPayroll } from "../../../hooks/useStellaPayroll";
import { STELLA_RASPBERRY, STELLA_PETAL, STELLA_INK, STELLA_TINT } from "../stellaTheme";
import { IadmModal } from "../../../components/IadmModal";
import { openAskArgus } from "../../../lib/askArgusOpen";
import { BRAND } from "../../../config/brand";
import { PAYROLL_WORDS } from "../../../lib/stellaPayroll";

export const P = {
  ink: "#0B1C24", muted: "#5A7A8A", faint: "#94A3B8", line: "#E2E8F0", ok: "#047857", okSoft: "#ECFDF5",
  warn: "#B45309", warnSoft: "#FFFBEB", bad: "#B91C1C", badSoft: "#FEF2F2", stella: STELLA_RASPBERRY, petal: STELLA_PETAL,
  stellaInk: STELLA_INK, tint: STELLA_TINT,
};
export const card: CSSProperties = { border: `1px solid ${STELLA_PETAL}`, borderRadius: 10, background: "#fff", padding: "12px 14px", minWidth: 0 };
export const h3: CSSProperties = { margin: "0 0 8px", fontSize: 13, fontWeight: 700, color: P.ink };
export const faint: CSSProperties = { fontSize: 11, color: P.muted };
export const btn = (kind: "primary" | "plain" | "ghost" | "danger" = "plain", disabled = false): CSSProperties => ({
  display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap",
  fontSize: 12, fontWeight: 600, padding: "8px 14px", borderRadius: 6, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.55 : 1,
  border: kind === "ghost" ? "1px solid transparent" : `1px solid ${kind === "primary" ? STELLA_RASPBERRY : kind === "danger" ? "#FECACA" : "#D7E3E8"}`,
  background: kind === "primary" ? STELLA_RASPBERRY : "#fff",
  color: kind === "primary" ? "#fff" : kind === "danger" ? P.bad : kind === "ghost" ? P.muted : P.ink,
});
export const pill = (tone: "ok" | "warn" | "bad" | "plain" | "stella"): CSSProperties => ({
  display: "inline-block", fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999, whiteSpace: "nowrap",
  background: tone === "ok" ? P.okSoft : tone === "warn" ? P.warnSoft : tone === "bad" ? P.badSoft : tone === "stella" ? STELLA_PETAL : "#F1F5F9",
  color: tone === "ok" ? P.ok : tone === "warn" ? P.warn : tone === "bad" ? P.bad : tone === "stella" ? STELLA_INK : P.muted,
});
export const r: CSSProperties = { textAlign: "right", fontVariantNumeric: "tabular-nums" };

/** "Payroll services provided by IDA AI" on every payroll page (Check is dropped, decision D7). */
export function PayrollFooter() {
  return <div style={{ ...faint, textAlign: "center", padding: "14px 0 4px", borderTop: `1px solid ${P.line}`, marginTop: 8 }} data-payroll-footer>{PAYROLL_WORDS.footer}</div>;
}

/** A notice in plain words (a saved note, what failed, what is not connected yet). */
export function Notice({ tone = "plain", children }: { tone?: "plain" | "ok" | "bad" | "stella"; children: ReactNode }) {
  const t = tone === "ok" ? { background: P.okSoft, color: P.ok, border: "1px solid #A7F3D0" }
    : tone === "bad" ? { background: P.badSoft, color: P.bad, border: "1px solid #FECACA" }
      : tone === "stella" ? { background: STELLA_TINT, color: STELLA_INK, border: `1px solid ${STELLA_PETAL}` }
        : { background: "#F1F5F9", color: "#334155", border: "1px solid transparent" };
  return <div role="status" style={{ ...t, borderRadius: 8, padding: "10px 12px", fontSize: 12 }}>{children}</div>;
}

/**
 * Where a part that waits on money movement or filing shows (pay stubs, tax forms, filed forms, the bank and tax
 * accounts). Until it is connected the frame says so: nothing is pretended.
 */
export function PayrollFrame({ name, children, note }: { name: string; children?: ReactNode; note?: string }) {
  return (
    <div style={{ border: `1px dashed ${STELLA_RASPBERRY}`, borderRadius: 10, background: STELLA_TINT, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 8 }} data-payroll-frame={name}>
      <span style={{ ...pill("stella"), alignSelf: "flex-start" }}>STELLA Payroll · {name}</span>
      {children}
      <div style={{ fontSize: 12, color: STELLA_INK }}>{note || PAYROLL_WORDS.notConnected}</div>
    </div>
  );
}

/** The business's plan beside a payroll page's title ("Growth"). Nothing while it is not known. */
export function PlanPill({ name, onOpen }: { name?: string | null; onOpen?: () => void }) {
  if (!name) return null;
  // The plan's name opens Compare plans (8 Dec 2026: Haiku and Codex both clicked it first to compare plans, and it did nothing).
  if (onOpen) return <button type="button" onClick={onOpen} title="Compare plans" style={{ ...pill("stella"), alignSelf: "center", border: "none", cursor: "pointer" }} data-payroll-plan={name} data-tour="payroll-plan-pill">{name}</button>;
  return <span style={{ ...pill("stella"), alignSelf: "center" }} data-payroll-plan={name}>{name}</span>;
}

/**
 * Screen 18: two doors, said plainly. Payroll questions: Ask IDA answers first, from the business's own payroll;
 * "Still stuck? Send it to IDA support" with how soon support replies on this plan (decision 8). The app: IDA support
 * or Ask IDA, as before.
 */
export function GetPayrollHelp({ open, onClose }: { open: boolean; onClose: () => void }) {
  const overview = useStellaPayroll(useEffectiveTenantId(), open);
  if (!open) return null;
  const support = overview?.support;
  const mail = `mailto:${BRAND.supportEmail}?subject=${encodeURIComponent("STELLA Payroll")}`;
  return (
    <IadmModal open onClose={onClose} product="stella" size="md" eyebrow="STELLA PAYROLL" title={PAYROLL_WORDS.getHelp}>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: "16px 20px" }} data-tour="payroll-help-panel">
        <div style={card} data-payroll-help-door="payroll">
          <div style={h3}>{PAYROLL_WORDS.helpPayroll}</div>
          <div style={{ fontSize: 12, color: P.ink, marginBottom: 8 }}>{support?.first_words || PAYROLL_WORDS.helpPayrollBody}</div>
          <button type="button" style={btn("primary")} onClick={() => { onClose(); openAskArgus({ newChat: true }); }} data-tour="payroll-help-ask">{PAYROLL_WORDS.helpAsk}</button>
          <div style={{ ...faint, marginTop: 8 }}>Quick starts: {PAYROLL_WORDS.helpQuick.join(" · ")}</div>
          <div style={{ borderTop: `1px solid ${P.line}`, marginTop: 10, paddingTop: 10, display: "flex", flexDirection: "column", gap: 6, alignItems: "flex-start" }}>
            {support?.then_words && <div style={{ fontSize: 12, color: P.ink }}>{support.then_words}</div>}
            <a href={mail} style={{ ...btn(), textDecoration: "none", whiteSpace: "normal" }} data-tour="payroll-help-still-stuck">{PAYROLL_WORDS.helpStillStuck}</a>
            {(support?.reply_words || overview?.plan?.support_words) && <div style={faint} data-payroll-help-reply>{support?.reply_words || overview?.plan?.support_words}</div>}
          </div>
        </div>
        <div style={card} data-payroll-help-door="app">
          <div style={h3}>{PAYROLL_WORDS.helpApp}</div>
          <div style={{ fontSize: 12, color: P.ink, marginBottom: 8 }}>{PAYROLL_WORDS.helpAppBody}</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a href={mail} style={{ ...btn(), textDecoration: "none" }} data-tour="payroll-help-contact">{PAYROLL_WORDS.helpContact}</a>
            <button type="button" style={btn()} onClick={() => { onClose(); openAskArgus({}); }} data-tour="payroll-help-ask-ida">{PAYROLL_WORDS.helpAskIda}</button>
          </div>
        </div>
        <PayrollFooter />
      </div>
    </IadmModal>
  );
}

/** A label + value row (the money breakdown). */
export function Row({ k, v, strong, sub, testId }: { k: ReactNode; v: ReactNode; strong?: boolean; sub?: boolean; testId?: string }) {
  return (
    <div data-row={testId} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: sub ? "2px 0 2px 14px" : "6px 0", borderBottom: sub ? 0 : `1px dashed ${P.line}`, fontSize: sub ? 11 : 12, color: sub ? P.muted : P.ink, fontWeight: strong ? 700 : 400 }}>
      <span>{k}</span><span style={r}>{v}</span>
    </div>
  );
}
