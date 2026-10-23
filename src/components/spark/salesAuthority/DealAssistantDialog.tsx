// DealAssistantDialog — SPARK Sales Authority: the AI deal assistant on a deal
// card. "Summarize this deal" or "Draft my next email": one metered call
// through ARGUS (LUMEN POST /api/v1/deals/:id/assistant, spark_sales_ai_assistant),
// and only with the AI usage plan. Nothing is sent: the rep reads, copies and
// sends the email themselves.
import { useEffect, useRef, useState } from "react";
import { SparkDrawer } from "../SparkDrawer";
import { AUTHORITY_WORDS } from "../../../lib/salesAuthority";

interface Api { post: <T>(path: string, body?: unknown) => Promise<T> }

export function DealAssistantDialog({ api, deal, kind, onClose, errorWords }: {
  api: Api;
  deal: { id: number; title: string };
  kind: "summary" | "email";
  onClose: () => void;
  errorWords: (err: unknown) => string;
}) {
  const [text, setText] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [copied, setCopied] = useState(false);
  const [which, setWhich] = useState(kind);
  // ONE metered call per press. The call is asked by key (deal + kind), never
  // by render: a parent that re-renders, or React's development double-run,
  // must not spend the business's AI usage twice (found clicking, 23 Oct 2026:
  // one press made 8 calls when this was an effect on the api object).
  const postRef = useRef(api.post);
  postRef.current = api.post;
  const wordsRef = useRef(errorWords);
  wordsRef.current = errorWords;
  const asked = useRef<string | null>(null);

  useEffect(() => {
    const key = `${deal.id}:${which}`;
    if (asked.current === key) return;
    asked.current = key;
    setBusy(true); setErr(null); setText(null); setCopied(false);
    postRef.current<{ data: { text: string } }>(`/api/v1/deals/${deal.id}/assistant`, { kind: which })
      .then((r) => { if (asked.current === key) setText(r.data?.text || ""); })
      .catch((e) => { if (asked.current === key) setErr(wordsRef.current(e)); })
      .finally(() => { if (asked.current === key) setBusy(false); });
  }, [deal.id, which]);

  async function copy() {
    try { await navigator.clipboard.writeText(text || ""); setCopied(true); } catch { setCopied(false); }
  }

  return (
    <SparkDrawer
      open
      onClose={onClose}
      title={which === "summary" ? AUTHORITY_WORDS.summarize : AUTHORITY_WORDS.draftEmail}
      subtitle={`${deal.title} · ${AUTHORITY_WORDS.assistantUsage}`}
      footer={
        <>
          <button onClick={() => setWhich(which === "summary" ? "email" : "summary")} disabled={busy} className="spark-btn spark-btn-secondary" data-assistant-switch>
            {which === "summary" ? AUTHORITY_WORDS.draftEmail : AUTHORITY_WORDS.summarize}
          </button>
          <button onClick={() => void copy()} disabled={busy || !text} className="spark-btn spark-btn-primary" data-assistant-copy>
            {copied ? AUTHORITY_WORDS.assistantCopied : AUTHORITY_WORDS.assistantCopy}
          </button>
        </>
      }
    >
      {busy && <p className="text-sm text-slate-500" data-assistant-busy>Reading the deal…</p>}
      {err && <p className="text-sm text-rose-700" role="alert" data-assistant-error>{err}</p>}
      {text !== null && !busy && (
        <pre className="whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800" style={{ fontFamily: "inherit" }} data-assistant-text={which}>{text}</pre>
      )}
    </SparkDrawer>
  );
}

export default DealAssistantDialog;
