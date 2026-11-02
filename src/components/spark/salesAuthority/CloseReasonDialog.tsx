// CloseReasonDialog — SPARK Sales Authority: why a deal was lost (required)
// or won (optional), from the picklist plus "Other" with the person's words.
// The API checks the same rule (LUMEN services/sales/forecastReasons.js), so a
// close without a loss reason is refused there too.
import { useState } from "react";
import { SparkDrawer } from "../SparkDrawer";
import { AUTHORITY_WORDS, OTHER, closeBody } from "../../../lib/salesAuthority";

export function CloseReasonDialog({ status, title, reasons, onCancel, onConfirm, busy = false, error = null }: {
  status: "won" | "lost";
  title: string;
  reasons: string[];
  onCancel: () => void;
  onConfirm: (body: Record<string, string | null>) => void;
  busy?: boolean;
  error?: string | null;
}) {
  const [choice, setChoice] = useState("");
  const [words, setWords] = useState("");
  const [local, setLocal] = useState<string | null>(null);
  const lost = status === "lost";

  function confirm() {
    const out = closeBody(status, choice, words, lost);
    if ("error" in out) { setLocal(out.error); return; }
    setLocal(null);
    onConfirm(out.body);
  }

  return (
    <SparkDrawer
      open
      onClose={onCancel}
      title={lost ? AUTHORITY_WORDS.lossTitle : AUTHORITY_WORDS.winTitle}
      subtitle={title}
      footer={
        <>
          <button onClick={onCancel} className="spark-btn spark-btn-secondary">Cancel</button>
          <button onClick={confirm} disabled={busy} className="spark-btn spark-btn-primary" data-close-reason-confirm={status}>
            {lost ? AUTHORITY_WORDS.markLost : AUTHORITY_WORDS.markWon}
          </button>
        </>
      }
    >
      <div className="space-y-1" role="radiogroup" data-close-reasons={status}>
        {reasons.map((r) => (
          <label key={r} className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${choice === r ? "border-emerald-400 bg-emerald-50" : "border-slate-200 hover:bg-slate-50"}`}>
            <input type="radio" name="close-reason" value={r} checked={choice === r} onChange={() => setChoice(r)} data-close-reason={r} />
            <span>{r}</span>
          </label>
        ))}
      </div>
      {choice === OTHER && (
        <div className="spark-field mt-2">
          <input className="spark-field-input" value={words} onChange={(e) => setWords(e.target.value)} placeholder={AUTHORITY_WORDS.otherPlaceholder} maxLength={240} autoFocus data-close-reason-other />
        </div>
      )}
      {(local || error) && <p className="mt-2 text-xs text-rose-700" role="alert" data-close-reason-error>{local || error}</p>}
    </SparkDrawer>
  );
}

export default CloseReasonDialog;
