// PayrollChecker - the cards the plans add to Run payroll (mockup walks/MOCKUP_STELLA_PAYROLL_PLANS_2026-12-07.html,
// approved by Brandon 7 Dec 2026):
//   part 3 screen 1  IDA Payroll Checker on Review and approve (Growth and Authority): each finding says what and
//                    compared with what, with Looks right and Fix it; every finding needs an answer before Approve
//                    (decision 1). An answered finding shows its answer and can be un-answered.
//   part 3 screen 3  Essentials: one plain line with "See Growth", nothing in the way of Approve
//   part 4 screen 1  Faster deposits on Run payroll: on or not, A a payroll reserve, B 3 clean payrolls ("1 of 3")
//   part 4 screen 2  Set up a payroll reserve: three rows, four notes, Cancel / Set up the reserve
//   part 4 screen 3  When a payroll can't go next-day: Check again, Move payday, and the reserve line
// The words are the server's (GET /ledger/payroll/stella, /drafts/:id, /reserve).
import { useEffect, useState } from "react";
import { useStellaApi } from "../../../hooks/useStellaApi";
import { usePayrollApi } from "../../../hooks/usePayrollApi";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { IadmModal } from "../../../components/IadmModal";
import { PAYROLL_WORDS as W } from "../../../lib/stellaPayroll";
import { PLAN_WORDS as PW, type CheckerData, type FastBlock, type FasterDeposits, type Finding, type ReserveData } from "../../../lib/stellaPayrollPlans";
import { P, card, h3, faint, btn, pill, Notice, Row } from "./PayrollParts";

/** Part 3: the Checker card (state "on"), or the one upsell line (state "upsell"). Nothing when it has nothing to say. */
export function CheckerCard({ checker, busy, onAnswer, onSeePlan }: {
  checker: CheckerData | undefined; busy: boolean;
  onAnswer: (f: Finding, answer: "looks_right" | "fix_it" | null) => void; onSeePlan: () => void;
}) {
  if (!checker || checker.state === "off") return null;
  if (checker.state === "upsell") {
    if (!checker.upsell) return null;
    return (
      <div style={{ ...card, display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", background: P.tint }} data-tour="payroll-checker-upsell">
        <span style={{ fontSize: 12, color: P.stellaInk, flex: "1 1 260px" }}>{checker.upsell.words}</span>
        <button type="button" style={btn()} onClick={onSeePlan} data-tour="payroll-checker-see-growth">{checker.upsell.button}</button>
      </div>
    );
  }
  return (
    <div style={{ ...card, borderColor: checker.left > 0 ? P.stella : P.petal }} data-tour="payroll-checker" data-checker-left={checker.left}>
      <div style={{ ...h3, display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <span>{checker.title}</span>
        {checker.total > 0 && <span style={pill(checker.left > 0 ? "stella" : "ok")} data-checker-answered>{checker.answered_words}</span>}
      </div>
      {checker.findings.map((f) => (
        <div key={f.finding_id} style={{ display: "flex", gap: 10, alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", padding: "9px 0", borderTop: `1px solid ${P.line}` }}
          data-finding={f.finding_id} data-rule={f.rule} data-answer={f.answer || ""}>
          <div style={{ flex: "1 1 260px", minWidth: 0 }}>
            <span style={{ ...pill("plain"), marginRight: 6 }}>{f.rule_label}</span>
            <b style={{ fontSize: 13, color: P.ink }}>{f.headline}</b>
            <div style={{ fontSize: 12, color: P.muted, marginTop: 2 }}>{f.detail}</div>
          </div>
          {f.answer ? (
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <span style={pill("ok")} data-finding-answer>✓ {f.answer_words}</span>
              {f.answer !== "fixed" && <button type="button" style={btn("ghost", busy)} disabled={busy} onClick={() => onAnswer(f, null)} data-tour="payroll-checker-undo">{PW.undoAnswer}</button>}
            </div>
          ) : (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button type="button" style={btn("plain", busy)} disabled={busy} onClick={() => onAnswer(f, "looks_right")} data-tour="payroll-checker-looks-right">{PW.looksRight}</button>
              {f.fix && <button type="button" style={{ ...btn("plain", busy), whiteSpace: "normal", textAlign: "left" }} disabled={busy} onClick={() => onAnswer(f, "fix_it")} data-tour="payroll-checker-fix-it">{f.fix.label}</button>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/** Part 4 screen 3: the bank is short for a faster payroll. Two numbered choices and the reserve line. Nothing was taken. */
export function FastBlockCard({ block, busy, onCheckAgain, onMovePayday, onReserve }: {
  block: FastBlock | null | undefined; busy: boolean; onCheckAgain: () => void; onMovePayday: (payDate: string) => void; onReserve: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const [day, setDay] = useState("");
  if (!block) return null;
  return (
    <div style={{ ...card, borderColor: "#FECACA", background: P.badSoft }} data-tour="payroll-fast-block">
      <div style={{ fontSize: 13, fontWeight: 700, color: P.bad }}>{block.title}</div>
      <div style={{ fontSize: 12, color: P.ink, margin: "4px 0 8px" }}>{block.words}</div>
      {block.choices.map((c) => (
        <div key={c.key} style={{ display: "flex", gap: 10, alignItems: "flex-start", flexWrap: "wrap", padding: "8px 0", borderTop: "1px solid #FECACA" }} data-fast-choice={c.key}>
          <span aria-hidden style={{ flex: "0 0 24px", height: 24, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, background: "#fff", color: P.bad }}>{c.n}</span>
          <div style={{ flex: "1 1 220px", minWidth: 0 }}>
            <b style={{ fontSize: 13, color: P.ink }}>{c.title}</b>
            <div style={{ fontSize: 12, color: P.muted }}>{c.words}</div>
            {c.key === "move_payday" && picking && (
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }} data-tour="payroll-move-payday-pick">
                <select value={day} onChange={(e) => setDay(e.target.value)} aria-label="New payday" style={{ border: "1px solid #CBD5E1", borderRadius: 6, padding: "7px 9px", fontSize: 13, minWidth: 0, maxWidth: "100%" }}>
                  <option value="">Pick a payday</option>
                  {block.paydays.map((d) => <option key={d.pay_date} value={d.pay_date}>{d.words}</option>)}
                </select>
                <button type="button" style={btn("primary", busy || !day)} disabled={busy || !day} onClick={() => onMovePayday(day)} data-tour="payroll-move-payday-save">Move payday</button>
              </div>
            )}
          </div>
          {c.key === "check_again"
            ? <button type="button" style={btn("primary", busy)} disabled={busy} onClick={onCheckAgain} data-tour="payroll-check-again">{c.button}</button>
            : <button type="button" style={btn("plain", busy)} disabled={busy} onClick={() => setPicking((v) => !v)} data-tour="payroll-move-payday">{c.button}</button>}
        </div>
      ))}
      <div style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", paddingTop: 8, borderTop: "1px solid #FECACA" }}>
        <span style={{ fontSize: 12, color: P.ink, flex: "1 1 240px" }}>{block.reserve.words}</span>
        <button type="button" style={btn()} onClick={onReserve} data-tour="payroll-fast-block-reserve">{block.reserve.button}</button>
      </div>
    </div>
  );
}

/** Part 4 screen 1: where the owner stands on faster deposits (Growth and Authority). */
export function FasterDepositsCard({ faster, onReserve }: { faster: FasterDeposits | null | undefined; onReserve: () => void }) {
  if (!faster) return null;
  const letter = { flex: "0 0 26px", height: 26, borderRadius: 99, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, background: P.petal, color: P.stellaInk } as const;
  return (
    <div style={card} data-tour="payroll-faster-deposits" data-faster-on={faster.on ? "1" : "0"}>
      <div style={{ ...h3, display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <span>{faster.title}</span><span style={pill(faster.on ? "ok" : "plain")}>{faster.status_words}</span>
      </div>
      <div style={{ fontSize: 12, color: P.ink, marginBottom: 6 }}>{faster.lead}</div>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start", flexWrap: "wrap", padding: "8px 0", borderTop: `1px solid ${P.line}` }} data-faster-way="reserve">
        <span aria-hidden style={letter}>A</span>
        <div style={{ flex: "1 1 220px", minWidth: 0 }}><b style={{ fontSize: 13, color: P.ink }}>{faster.reserve.title}</b><div style={{ fontSize: 12, color: P.muted }}>{faster.reserve.words}</div></div>
        {faster.reserve.status_words && <span style={pill(faster.reserve.status === "held" ? "ok" : "warn")}>{faster.reserve.status_words}</span>}
        {faster.reserve.button && <button type="button" style={btn("primary")} onClick={onReserve} data-tour="payroll-reserve-open">{faster.reserve.button}</button>}
        {/* Asked for / On: the amount, why, and "nothing taken until IDA asks again" are one press away (8 Dec 2026, Codex). */}
        {!faster.reserve.button && faster.reserve.status && <button type="button" style={btn()} onClick={onReserve} data-tour="payroll-reserve-see">See the reserve</button>}
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start", flexWrap: "wrap", padding: "8px 0", borderTop: `1px solid ${P.line}` }} data-faster-way="clean">
        <span aria-hidden style={letter}>B</span>
        <div style={{ flex: "1 1 220px", minWidth: 0 }}><b style={{ fontSize: 13, color: P.ink }}>{faster.clean.title}</b><div style={{ fontSize: 12, color: P.muted }}>{faster.clean.words}</div></div>
        <span style={pill(faster.clean.done >= faster.clean.needed ? "ok" : "stella")} data-clean-progress>{faster.clean.progress_words}</span>
      </div>
    </div>
  );
}

/** Part 4 screen 2: Set up a payroll reserve. The request is recorded; no money moves until bank transfers are connected. */
export function ReserveWindow({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (message: string) => void }) {
  const { get, ready } = useStellaApi();
  const { send } = usePayrollApi();
  const [data, setData] = useState<ReserveData | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!open || !ready) return;
    let alive = true;
    setData(null); setNote(null);
    get<ReserveData>("/ledger/payroll/stella/reserve").then((d) => { if (alive) setData(d); }).catch((e) => { if (alive) setNote(apiErrorMessage(e)); });
    return () => { alive = false; };
  }, [open, ready, get]);
  if (!open) return null;
  const request = async () => {
    setBusy(true); setNote(null);
    try { const r = await send("POST", "/ledger/payroll/stella/reserve", { agree: true }); onDone(r.message || "Reserve request recorded."); }
    catch (e) { setNote(apiErrorMessage(e)); }
    finally { setBusy(false); }
  };
  return (
    <IadmModal open onClose={onClose} product="stella" size="md" eyebrow="STELLA PAYROLL" title={data?.status ? "Your payroll reserve" : data?.title || "Set up a payroll reserve"}
      footer={(
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <button type="button" style={btn()} onClick={onClose} data-tour="payroll-reserve-cancel">{data?.status ? "Close" : W.cancel}</button>
          {!data?.status && <button type="button" style={btn("primary", busy || !data?.can_request)} disabled={busy || !data?.can_request} onClick={request} data-tour="payroll-reserve-confirm">{data?.confirm_label || "Set up the reserve"}</button>}
        </div>
      )}>
      <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: 10 }} data-tour="payroll-reserve-window">
        {!data && !note && <div style={faint}>Working out your reserve…</div>}
        {data && (
          <>
            <div>{data.rows.map((x, i) => <Row key={x.k} k={x.k} v={x.v} strong={i === 0} />)}</div>
            {data.status_words && <div><span style={pill("warn")}>{data.status_words}</span></div>}
            {data.notes.map((n) => (
              <div key={n.title} style={{ fontSize: 12, color: P.ink }}><b>{n.title}</b> <span style={{ color: P.muted }}>{n.words}</span></div>
            ))}
            {!data.connected && data.not_connected_words && <Notice tone="stella">{data.not_connected_words}</Notice>}
            {!data.can_request && data.cannot_words && <Notice>{data.cannot_words}</Notice>}
          </>
        )}
        {note && <Notice tone="bad">{note}</Notice>}
      </div>
    </IadmModal>
  );
}
