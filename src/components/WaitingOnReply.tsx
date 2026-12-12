// WaitingOnReply - Home's "Needs you" line for people waiting on a reply (Brandon, 8 Dec 2026, Q5), drawn like
// TimeOffNeedsYou, and the combined list it opens (route /app/waiting-on-reply). One line, both sources:
// Conversations (unread) and Service Requests (not answered yet). Each source is read only when its product is on.
import { useEffect, useState } from "react";
import { DealOutreachDrawer } from "./spark/salesGrowth/DealOutreachDrawer";
import { Link } from "react-router-dom";
import { useOliverApi } from "../hooks/useOliverApi";
import { useSparkApi } from "../hooks/useSparkApi";
import { useEnabledServices } from "../hooks/useEnabledServices";
import {
  WAITING_CONVERSATIONS_PATH, WAITING_INQUIRIES_PATH, WAITING_ROUTE, WAITING_TITLE, conversationRows, inquiryRows, newestWaitingLead, type InquiryLead, mergeWaiting, requestRows, waitingWords, type WaitingRow,
} from "../lib/waitingOnReply";

interface Waiting { rows: WaitingRow[]; loaded: boolean }

/** Reads both lists. A source that fails adds nothing; it never empties the other. */
export function useWaitingOnReply(): Waiting {
  const oliver = useOliverApi();
  const spark = useSparkApi();
  const { enabledServices } = useEnabledServices();
  const hasOliver = enabledServices.has("oliver_service_requests") || enabledServices.has("oliver_dashboard") || enabledServices.has("oliver_jobs");
  const hasSpark = enabledServices.has("spark_conversations");
  const hasInbox = enabledServices.has("spark_lead_inbox");
  const [state, setState] = useState<Waiting>({ rows: [], loaded: false });
  useEffect(() => {
    let live = true;
    (async () => {
      const lists: WaitingRow[][] = [];
      const jobs: Promise<void>[] = [];
      if (hasSpark && spark.ready) {
        jobs.push(spark.get<{ data?: Parameters<typeof conversationRows>[0] }>(WAITING_CONVERSATIONS_PATH)
          .then((r) => { lists.push(conversationRows(r?.data)); }, () => { /* leaves Conversations out */ }));
      }
      if (hasInbox && spark.ready) {
        jobs.push(spark.get<{ data?: InquiryLead[] }>(WAITING_INQUIRIES_PATH)
          .then((r) => { lists.push(inquiryRows(r?.data)); }, () => { /* leaves the Lead Inbox out */ }));
      }
      if (hasOliver && oliver.ready) {
        jobs.push(Promise.all([
          oliver.get<Parameters<typeof requestRows>[0]>("/jobs?status=inquiry").catch(() => []),
          oliver.get<Parameters<typeof requestRows>[0]>("/booking/pending").catch(() => []),
        ]).then(([a, b]) => { lists.push(requestRows([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])])); }));
      }
      await Promise.all(jobs);
      if (live) setState({ rows: mergeWaiting(...lists), loaded: true });
    })();
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasSpark, hasInbox, hasOliver, spark.ready, oliver.ready]);
  return state;
}

/** The Needs you line on Home. Shows only while somebody waits. */
export function WaitingOnReplyNeedsYou() {
  const { rows } = useWaitingOnReply();
  const spark = useSparkApi();
  const [callOpen, setCallOpen] = useState(false);
  if (!rows.length) return null;
  const { title, words } = waitingWords(rows);
  const newest = newestWaitingLead(rows);
  return (
    <section className="iadm-card" aria-label="Needs you" data-tour="home-needs-you-waiting-reply" data-testid="needs-you-waiting-reply">
      <div className="iadm-card-body flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-64">
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">Needs you</span>
          <p className="mt-1 text-sm font-semibold text-slate-900">{title}</p>
          <p className="text-xs text-slate-600" data-needs-you-words>{words}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {newest && (
            <Link to={newest.to} className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800" title={`Open ${newest.who}, the newest lead waiting for your reply`} data-testid="home-newest-lead-waiting">Newest lead waiting</Link>
          )}
          {newest && (
            <button type="button" onClick={() => setCallOpen(true)} className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800" title={`Log a call with ${newest.who}`} data-testid="home-newest-lead-log-call">Log a call</button>
          )}
          <Link to={WAITING_ROUTE} className="inline-flex items-center rounded-md bg-oliver-teal px-3 py-2 text-xs font-semibold text-white" data-tour="home-needs-you-waiting-reply-open">See who</Link>
        </div>
      </div>
      {newest && callOpen && (
        <DealOutreachDrawer api={{ get: spark.get, post: (p, b) => spark.post(p, b) }} target={{ kind: "lead", id: newest.leadId, name: newest.who }} initialTab="call" onClose={() => setCallOpen(false)} />
      )}
    </section>
  );
}

function ago(iso: string | null): string {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} days ago`;
}

/** The combined list: who, what they wrote, where, how long; each row opens where the reply is written. */
export default function WaitingOnReplyPage() {
  const { rows, loaded } = useWaitingOnReply();
  return (
    <div className="insights-shell space-y-4 px-2 lg:px-0" data-testid="waiting-on-reply-page">
      <section className="iadm-card">
        <div className="iadm-card-body">
          <Link to="/app/overview" className="text-xs font-semibold text-slate-600 underline">Back to Home</Link>
          <h1 className="mt-1 text-2xl font-semibold">{WAITING_TITLE}</h1>
          <p className="mt-1 text-sm text-gray-600">People who wrote to you in Conversations or sent a service request, in one list. The one waiting longest is first.</p>
        </div>
      </section>
      <section className="iadm-card">
        <div className="iadm-card-body">
          {!loaded ? <p className="text-sm text-slate-500">Loading…</p> : rows.length === 0 ? (
            <p className="text-sm text-slate-700" data-testid="waiting-empty">Nobody is waiting on you. New messages and service requests show here.</p>
          ) : (
            <ul className="divide-y divide-slate-100" data-testid="waiting-list">
              {rows.map((r) => (
                <li key={r.key}>
                  <Link to={r.href} className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 py-2 hover:bg-slate-50" data-testid="waiting-row">
                    <span className="min-w-0 flex-1 basis-56">
                      <span className="block truncate text-sm font-semibold text-slate-900">{r.who}</span>
                      <span className="block truncate text-xs text-slate-600">{r.what}</span>
                    </span>
                    <span className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">{r.from === "conversation" ? "Conversations" : r.from === "inquiry" ? "Lead Inbox" : "Service Requests"}</span>
                      <span>{ago(r.when)}</span>
                      <span className="font-semibold text-slate-800">Reply</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
