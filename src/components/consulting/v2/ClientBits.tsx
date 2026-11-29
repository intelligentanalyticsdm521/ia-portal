// ClientBits - the small pieces every client Consulting v2 screen shares
// (approved client mockup, 17 Nov 2026): the stage pill, the page heading, the
// loading / error / empty states and the discovery call cards.
//
// Discovery call wording (C8, the rule: "discovery call", never "free"): the
// full card says "Book a discovery call to start working with {agency}", the
// Home card "Need something new?" and the compact card under other pages.
import type { ReactNode } from "react";
import { Calendar, ExternalLink } from "lucide-react";
import { IA_CONSULTING_BOOKING_URL } from "../../../config/brand";
import { PLATFORM_ACCENT } from "../../../config/productTheme";
import { isClientTurn, stageWords } from "../../../lib/consultingClient";
import { useAgencyName, fillAgency } from "../../../lib/agencyName";

export const STAGE_TINT: Readonly<Record<string, string>> = Object.freeze({
  submitted: "#64748B", in_progress: "#D97706", your_review: "#2563EB",
  in_revision: "#B45309", approved: "#059669", done: "#334155",
});

export function StagePill({ stage }: { stage: string }) {
  const turn = isClientTurn(stage);
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${turn ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}
      data-parity="C4.2 C4.3 C4.4 C5.9 C5.27">
      {stageWords(stage)}
    </span>
  );
}

export function PageHeading({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-lg font-bold text-slate-900" data-tour="consulting-page-heading">{title}</h2>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Loading({ what, parity }: { what: string; parity?: string }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500" data-parity={parity}>Loading {what}…</div>;
}

export function ErrorCard({ what, message, onRetry, parity }: { what: string; message: string; onRetry: () => void; parity?: string }) {
  return (
    <div className="rounded-xl border border-rose-200 bg-white p-4" data-parity={parity}>
      <div className="text-sm font-semibold text-rose-700">Couldn&apos;t load {what}.</div>
      <p className="mt-1 text-xs text-slate-500">{message}</p>
      <button type="button" onClick={onRetry} className="mt-2 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50">
        Try again
      </button>
    </div>
  );
}

export function Empty({ icon, title, children, parity }: { icon?: ReactNode; title: string; children?: ReactNode; parity?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 px-6 py-10 text-center" data-parity={parity} data-tour="consulting-empty">
      {icon && <div className="mx-auto mb-2 flex justify-center text-slate-400">{icon}</div>}
      <div className="text-sm font-semibold text-slate-700">{title}</div>
      {children && <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">{children}</p>}
    </div>
  );
}

function bookHref(url?: string | null) { return url || IA_CONSULTING_BOOKING_URL; }

/** Home's card and the compact card under the other pages. */
export function BookDiscoveryCard({ bookUrl, variant = "home" }: { bookUrl?: string | null; variant?: "home" | "compact" }) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
      style={{ borderColor: variant === "home" ? PLATFORM_ACCENT : undefined }} data-tour="consulting-book-call" data-parity="C1.9 C8.3 C8.4 C8.5 C8.6">
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-slate-900">{variant === "home" ? "Need something new?" : "Need more consulting support?"}</h3>
        <p className="text-xs text-slate-500">Book a discovery call to start a new project or add Build Your Brand to your account.</p>
      </div>
      <a href={bookHref(bookUrl)} target="_blank" rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-1.5 self-start rounded-md px-3 py-1.5 text-xs font-semibold text-white sm:self-auto" style={{ background: PLATFORM_ACCENT }}>
        Book a discovery call <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}

/** Nothing unlocked yet: the full page card (scope C1.3, C8.1, C8.2). */
export function BookDiscoveryFull({ bookUrl }: { bookUrl?: string | null }) {
  const agencyName = useAgencyName();
  return (
    <div className="arion-page">
      <div className="mx-auto max-w-2xl py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center" data-parity="C1.3 C8.1 C8.2">
          <Calendar className="mx-auto mb-3 h-8 w-8 text-slate-500" />
          <h1 className="mb-2 text-xl font-bold text-slate-900">{fillAgency("Book a discovery call to start working with {agency}", agencyName)}</h1>
          <p className="mb-6 text-sm text-slate-600">
            Requests, projects and files show here once you have Build Your Brand or an open project. Book a discovery call and we&apos;ll plan your first project together.
          </p>
          <a href={bookHref(bookUrl)} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ background: PLATFORM_ACCENT }}>
            Book my discovery call <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
