/**
 * PhoneStop - "Open this on a tablet or computer" (9 Nov 2026, approved mockup
 * "Phone, tablet and computer", the phone stop screen). The hands-on editors show
 * it on a phone instead of the editor (lib/phoneStop.ts lists them); a tablet
 * and a computer keep the editor.
 *
 *   title / subtitle   what it is ("Website Studio", "Home page")
 *   a monitor icon, "Open this on a tablet or computer", why ("Editing a page by
 *   hand needs a bigger screen.", per editor)
 *   Email me the link            (dark) LUMEN emails the signed-in person the link
 *                                to this screen; if it can't, the link is shown to copy
 *   Or ask ARGUS to change it    (light) the Ask ARGUS bubble on a new chat
 *
 * `screen`: the whole screen above the tab bar, with Back at the top left (an editor
 * that opens over a page); `inline`: a card in the page (FORGE's grid, a report table).
 *
 * PhoneGate is the switch: on a phone the stop, otherwise the editor, so an editor
 * never mounts (or says it owns the screen) on a phone.
 */
import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Monitor } from "lucide-react";
import { useIsPhone } from "../../hooks/useBreakpoint";
import { useInsideFeatureLock } from "../featureLockedContext";
import { useSparkApi } from "../../hooks/useSparkApi";
import { openAskArgus } from "../../lib/askArgusOpen";
import {
  ASK_ARGUS_LABEL, COPIED_WORDS, COPY_LABEL, EMAIL_LINK_PATH, EMAIL_ME_LABEL, NOT_SENT_WORDS, SENDING_WORDS, SENT_WORDS, STOP_TITLE,
  emailLinkBody, fullLink, linkPathOf, stopWhy, type StopNoun,
} from "../../lib/phoneStop";

export interface PhoneStopProps {
  title: string;
  subtitle?: string | null;
  noun: StopNoun;
  variant?: "screen" | "inline";
  /** The screen variant's Back (top left): close the editor. */
  onBack?: () => void;
}

type Send = "idle" | "sending" | "sent" | "failed";

function StopBody({ title, noun }: { title: string; noun: StopNoun }) {
  const spark = useSparkApi();
  const [send, setSend] = useState<Send>("idle");
  const [copied, setCopied] = useState(false);
  const here = typeof window !== "undefined" ? window.location : { pathname: "/", search: "", origin: "" };
  const path = linkPathOf(here);
  const link = fullLink(here.origin, path);

  const emailMe = async () => {
    if (send === "sending" || send === "sent") return;
    setSend("sending");
    try {
      await spark.post<unknown>(EMAIL_LINK_PATH, emailLinkBody(path, title));
      setSend("sent");
    } catch {
      setSend("failed");
    }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); } catch { setCopied(false); }
  };

  return (
    <div className="flex flex-col items-center gap-2.5 px-5 py-6 text-center" data-phone-stop-body>
      <Monitor className="h-11 w-11 text-slate-800" aria-hidden />
      <p className="text-[15px] font-bold text-slate-900">{STOP_TITLE}</p>
      <p className="text-sm text-slate-600" data-phone-stop-why>{stopWhy(noun)}</p>
      <button
        type="button"
        onClick={() => void emailMe()}
        disabled={send === "sending" || send === "sent"}
        className="mt-1 min-h-[44px] w-full max-w-xs rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        data-phone-stop-email
      >
        {send === "sending" ? SENDING_WORDS : EMAIL_ME_LABEL}
      </button>
      {send === "sent" && <p className="text-xs text-slate-700" role="status" data-phone-stop-sent>{SENT_WORDS}</p>}
      {send === "failed" && (
        <div className="w-full max-w-xs text-left" role="status" data-phone-stop-failed>
          <p className="text-xs text-slate-700">{NOT_SENT_WORDS}</p>
          <div className="mt-1 flex gap-1.5">
            <input readOnly value={link} aria-label="The link to this screen" className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1 text-xs" onFocus={(e) => e.currentTarget.select()} data-phone-stop-link />
            <button type="button" onClick={() => void copy()} className="rounded border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700">{copied ? COPIED_WORDS : COPY_LABEL}</button>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => openAskArgus({ newChat: true })}
        className="min-h-[44px] w-full max-w-xs rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800"
        data-phone-stop-ask
      >
        {ASK_ARGUS_LABEL}
      </button>
    </div>
  );
}

export function PhoneStop({ title, subtitle, noun, variant = "screen", onBack }: PhoneStopProps) {
  if (variant === "inline") {
    return (
      <section className="rounded-xl bg-white ring-1 ring-slate-200" aria-label={title} data-phone-stop={noun}>
        <div className="border-b border-slate-100 px-4 py-2">
          <p className="text-sm font-bold text-slate-900">{title}</p>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        <StopBody title={title} noun={noun} />
      </section>
    );
  }
  const screen = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-phone-stop={noun}
      className="fixed inset-x-0 top-0 z-[8000] flex flex-col bg-white"
      style={{ bottom: "var(--iadm-tabbar-h, 0px)" }}
    >
      <div className="flex items-center gap-2 border-b border-slate-200 px-3 py-2">
        {onBack && (
          <button type="button" onClick={onBack} className="inline-flex min-h-[44px] items-center gap-1 rounded px-1 text-sm font-semibold text-slate-700" aria-label="Back" data-phone-stop-back>
            <ArrowLeft className="h-4 w-4" aria-hidden />Back
          </button>
        )}
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900">{title}</p>
          {subtitle && <p className="truncate text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-y-auto">
        <StopBody title={title} noun={noun} />
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(screen, document.body) : screen;
}

/** On a phone the stop; on a tablet or a computer the editor (never mounted on a phone). */
export function PhoneGate({ stop, children }: { stop: PhoneStopProps; children: ReactNode }) {
  const isPhone = useIsPhone();
  if (isPhone) return <PhoneStop {...stop} />;
  return <>{children}</>;
}

/**
 * A whole page that is not for a phone (Creative Studio; lib/phoneStop.ts PHONE_STOP_PAGES): on a
 * phone the stop as a card in the page, under the page's own header; otherwise the page.
 */
export function PhonePageGate({ title, subtitle, noun, children }: { title: string; subtitle?: string | null; noun: StopNoun; children: ReactNode }) {
  const isPhone = useIsPhone();
  // Not in the plan: only the plan lock shows, never the stop as well (D-PHONE-STOP-PLUS-PLAN-LOCK, 17 Nov 2026).
  const underPlanLock = useInsideFeatureLock();
  if (!isPhone || underPlanLock) return <>{children}</>;
  return (
    <div className="px-4 pb-4 pt-2" data-phone-page-stop>
      <PhoneStop variant="inline" title={title} subtitle={subtitle} noun={noun} />
    </div>
  );
}

export default PhoneStop;
