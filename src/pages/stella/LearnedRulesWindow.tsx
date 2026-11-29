// LearnedRulesWindow — "What STELLA learned" (RR-s6.3; 28 Nov 2026).
//
// One click in the Inbox taught a rule nobody could see or remove. This lists every rule made from the
// owner's own answers, one row per rule, with Forget.
//
// It is the STANDARD record window (IadmModal size "info"), opened from a link beside "Edit categories".
// The mockup drew a side pane; side panels are retired, so the window rule won
// (DESIGN_DECISIONS_FROM_EXISTING_STRUCTURES_2026-11-28, row RR-s6.3).
//
// oliver-api routes/stellaLedger.js: GET /ledger/learned-rules, DELETE /ledger/learned-rules/:id.
import { useCallback, useEffect, useState } from "react";
import { IadmModal } from "../../components/IadmModal";
import { RecordWindowFooter } from "../../components/RecordWindowFooter";
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";
import { useStellaApi } from "../../hooks/useStellaApi";
import { STELLA_PETAL } from "./StellaShell";
import { LEARNED_WORDS as W, forgetAsk, learnedCountLabel, type LearnedRule } from "./learnedRulesWords";

export function LearnedRulesWindow({ onClose, onChanged }: { onClose: () => void; onChanged?: () => void }) {
  const { get, del, ready } = useStellaApi();
  const [rules, setRules] = useState<LearnedRule[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [ask, setAsk] = useState<ConfirmAsk | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try { setRules((await get<LearnedRule[]>("/ledger/learned-rules")) || []); }
    catch (e) { setErr(e instanceof Error ? e.message : W.loadFailed); setRules([]); }
  }, [get]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  async function forget(rule: LearnedRule) {
    setBusy(rule.rule_id); setErr(null);
    try {
      const r = await del<{ message?: string }>(`/ledger/learned-rules/${rule.rule_id}`);
      setNote(r?.message || W.forgotten);
      setRules((prev) => (prev || []).filter((x) => x.rule_id !== rule.rule_id));
      onChanged?.();
    } catch (e) {
      setErr(e instanceof Error ? e.message : W.forgetFailed);
    } finally { setBusy(null); }
  }

  return (
    <IadmModal
      open
      onClose={onClose}
      product="stella"
      size="info"
      eyebrow="STELLA · INBOX"
      title={W.title}
      subtitle={rules ? learnedCountLabel(rules.length) : W.loading}
      footer={<RecordWindowFooter product="stella" actions={[{ key: "close", label: "Close", closes: true }]} />}
    >
      <div data-tour="stella-learned-window" style={{ padding: "20px 24px", display: "grid", gap: 12 }}>
        <div style={{ fontSize: 12, color: "#5A7A8A", lineHeight: 1.55 }}>{W.intro}</div>
        {note && !err && <div style={{ padding: 10, fontSize: 12, background: "#ECFDF5", color: "#047857", border: "1px solid #A7F3D0", borderRadius: 6 }}>{"✓"} {note}</div>}
        {err && <div role="alert" style={{ padding: 10, fontSize: 12, background: "#FEF2F2", color: "#991B1B", border: "1px solid #FECACA", borderRadius: 6 }}>{err}</div>}
        {!rules ? (
          <div style={{ fontSize: 12, color: "#5A7A8A" }}>{W.loading}</div>
        ) : rules.length === 0 ? (
          <div data-tour="stella-learned-empty" style={{ border: `1px solid ${STELLA_PETAL}`, borderRadius: 10, padding: "24px 18px", textAlign: "center" }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#0B1C24" }}>{W.emptyTitle}</div>
            <div style={{ fontSize: 12, color: "#5A7A8A", marginTop: 4 }}>{W.emptyDetail}</div>
          </div>
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, border: `1px solid ${STELLA_PETAL}`, borderRadius: 10 }}>
            {rules.map((r, i) => (
              <li key={r.rule_id} data-rule={r.rule_id}
                style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "11px 14px", borderTop: i ? `1px solid ${STELLA_PETAL}` : undefined }}>
                <span style={{ minWidth: 0, flex: "1 1 240px" }}>
                  <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#0B1C24", overflowWrap: "anywhere" }}>{r.title}</span>
                  <span style={{ display: "block", fontSize: 11, color: "#5A7A8A" }}>{r.detail}{r.used ? "" : ` · ${W.notUsedYet}`}</span>
                </span>
                <button type="button" data-tour="stella-learned-forget" disabled={busy === r.rule_id}
                  onClick={() => setAsk({ ...forgetAsk(r), onConfirm: () => void forget(r) })}
                  style={{ minHeight: 36, padding: "6px 12px", fontSize: 12, fontWeight: 600, borderRadius: 8, background: "#fff", color: "#B91C1C", border: "1px solid #FCA5A5", cursor: "pointer", opacity: busy === r.rule_id ? 0.55 : 1 }}>
                  {busy === r.rule_id ? W.forgetting : W.forget}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <ConfirmDialog ask={ask} product="stella" onClose={() => setAsk(null)} z={60} />
    </IadmModal>
  );
}

export default LearnedRulesWindow;
