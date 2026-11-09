// BookingLinkDrawer — "Booking links that move a deal forward" on a deal card
// (SPARK Sales Essentials, catalog key spark_sales_booking_links; 23 Oct 2026).
//
// The rep picks one of the business's booking pages (OLIVER's booking system,
// read through LUMEN GET /api/v1/deals/booking-pages), the sales booking page
// first and picked to start with (every SPARK Sales plan has one, set up in
// Deals > Sales settings > Your sales booking page; 2 Nov 2026), the stage the deal moves
// to when the link is sent and when the person books, and either sends it to
// the deal's person (LUMEN emails it) or copies it. LUMEN saves the link on the
// deal and, when the person books through it, moves the deal and logs it.
import { useEffect, useState } from "react";
import { Copy, Send } from "lucide-react";
import { SparkDrawer } from "../SparkDrawer";
import { SIGNAL_WORDS, bookingLinkWords, type BookingLink, type BookingPage } from "../../../lib/salesSignals";
import { defaultBookingPageId } from "../../../lib/salesApi";
import type { SalesDeal, SalesStage } from "../../../lib/salesBoard";

interface Api {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body: unknown) => Promise<T>;
}

export function BookingLinkDrawer({ api, deal, stages, onClose, onDone, errorWords }: {
  api: Api; deal: SalesDeal; stages: SalesStage[]; onClose: () => void;
  onDone: (notice: string) => void; errorWords: (err: unknown) => string;
}) {
  const [pages, setPages] = useState<BookingPage[] | null>(null);
  const [links, setLinks] = useState<BookingLink[]>([]);
  const [pageId, setPageId] = useState("");
  const [sentStage, setSentStage] = useState("");
  const [bookedStage, setBookedStage] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let off = false;
    api.get<{ data: { pages: BookingPage[] } }>("/api/v1/deals/booking-pages")
      .then((r) => { if (off) return; setPages(r.data?.pages || []); setPageId(defaultBookingPageId(r.data?.pages || [])); })
      .catch((err) => { if (!off) { setPages([]); setError(errorWords(err)); } });
    api.get<{ data: BookingLink[] }>(`/api/v1/deals/${deal.id}/booking-links`).then((r) => { if (!off) setLinks(r.data || []); }).catch(() => {});
    return () => { off = true; };
  }, [api, deal.id, errorWords]);

  const page = pages?.find((p) => p.booking_page_id === pageId) || null;

  async function make(send: boolean) {
    if (!page) { setError("Choose one of your booking pages."); return; }
    setBusy(true); setError(null);
    try {
      await api.post(`/api/v1/deals/${deal.id}/booking-link`, {
        booking_page_id: page.booking_page_id,
        sent_stage_id: sentStage ? Number(sentStage) : null,
        booked_stage_id: bookedStage ? Number(bookedStage) : null,
        message: message.trim() || null,
        send,
      });
      if (!send) {
        try { await navigator.clipboard.writeText(page.url); } catch { /* the link is still shown and saved */ }
        onDone(`${SIGNAL_WORDS.copied} ${page.url}`);
      } else {
        onDone(SIGNAL_WORDS.sentTo((deal as SalesDeal & { person_email?: string | null }).person_email || "the person on this deal"));
      }
    } catch (err) {
      setError(errorWords(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SparkDrawer
      open
      onClose={onClose}
      title={SIGNAL_WORDS.bookingTitle}
      subtitle={`${deal.title}. ${SIGNAL_WORDS.bookingHelp}`}
      footer={
        <>
          <button onClick={onClose} className="spark-btn spark-btn-secondary">Cancel</button>
          <button onClick={() => void make(false)} disabled={!page || busy} className="spark-btn spark-btn-secondary" data-booking-copy>
            <Copy className="h-3.5 w-3.5" /> {SIGNAL_WORDS.copy}
          </button>
          <button onClick={() => void make(true)} disabled={!page || busy} className="spark-btn spark-btn-primary" data-booking-send>
            <Send className="h-3.5 w-3.5" /> {busy ? SIGNAL_WORDS.sending : SIGNAL_WORDS.send}
          </button>
        </>
      }
    >
      {pages === null ? (
        <p className="text-xs text-slate-500">Loading your booking pages…</p>
      ) : pages.length === 0 ? (
        <p className="text-sm text-slate-600" data-booking-no-pages>{error || SIGNAL_WORDS.noPages}</p>
      ) : (
        <>
          <div className="spark-field">
            <label className="spark-field-label">{SIGNAL_WORDS.pickPage}</label>
            <select className="spark-field-select" value={pageId} onChange={(e) => setPageId(e.target.value)} data-booking-page>
              {pages.map((p) => <option key={p.booking_page_id} value={p.booking_page_id}>{p.kind === "sales" ? `${p.title} (${SIGNAL_WORDS.salesPage})` : p.title}</option>)}
            </select>
            {page && <p className="mt-1 break-all text-[11px] text-slate-500" data-booking-url>{page.url}</p>}
          </div>
          <div className="spark-field">
            <label className="spark-field-label">{SIGNAL_WORDS.onSend}</label>
            <select className="spark-field-select" value={sentStage} onChange={(e) => setSentStage(e.target.value)} data-booking-sent-stage>
              <option value="">{SIGNAL_WORDS.dontMove}</option>
              {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="spark-field">
            <label className="spark-field-label">{SIGNAL_WORDS.onBook}</label>
            <select className="spark-field-select" value={bookedStage} onChange={(e) => setBookedStage(e.target.value)} data-booking-booked-stage>
              <option value="">{SIGNAL_WORDS.dontMove}</option>
              {stages.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="spark-field">
            <label className="spark-field-label">{SIGNAL_WORDS.message}</label>
            <textarea className="spark-field-input" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={SIGNAL_WORDS.messagePlaceholder} data-booking-message />
          </div>
          {error && <p className="text-xs text-rose-700" role="alert" data-booking-error>{error}</p>}
        </>
      )}
      {links.length > 0 && (
        <div className="mt-3 border-t border-slate-100 pt-2" data-booking-links>
          <div className="text-xs font-semibold text-slate-700">On this deal</div>
          <ul className="mt-1 space-y-0.5">
            {links.map((l) => <li key={l.id} className="text-xs text-slate-600">{bookingLinkWords(l)}</li>)}
          </ul>
        </div>
      )}
    </SparkDrawer>
  );
}

export default BookingLinkDrawer;
