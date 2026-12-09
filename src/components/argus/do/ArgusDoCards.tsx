// ArgusDoCards - the proposal job's cards (ARGUS runs the business, approved by
// Brandon 9 Nov 2026: SCOPE_ARGUS_RUNS_THE_BUSINESS_2026-11-09 section 3 and the
// mockup's "Your example, step by step"). LUMEN's playbook
// (services/argus/doer/playbooks/proposal.js) sends one card a turn; the words on
// it are the server's, this draws them the way the mockup does, phone width first
// (the Ask ARGUS panel fills the screen on a phone):
//
//   customer_pick  "Making a proposal for Billy Joe: ... Is this who you mean?" a pick list + Someone else
//   customer_form  "I don't have a Billy Joe yet. Add them?" Name, Phone or email, Service address
//   sizes          "How big is it?" only the sizes the services are priced by + Measure on the map instead
//   measured       a saved measurement offered first: Use it / Type the sizes / Measure it on the map
//   map            Measure it on the map (opens Property Maps on the address) / I saved it / Type the sizes
//   template       "Template and look:" the strip, the default picked, "Theme: your brand kit ..."
//   words          "your standard text ✓", or Write it with AI / I'll write it, the save tick, Use these words
//   draft          "Your draft is ready: Proposal ...", the lines, Also add?, Review and send,
//                  Open in the proposal builder, the usage line. A customer added with the name only (J3): Customer
//                  details needed and Finish the customer in place of Review and send.
//
// Pressing a button never sends anything itself: it calls onAnswer(cardId,
// answer, words) (ArgusDoChat hands the shared store's answerCard in). A card
// already answered (its words are the owner's next message) offers nothing again.
import { useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, ExternalLink, MapPin } from "lucide-react";
import { TONE, productColor, textOnColor } from "../../../config/productTheme";
import type { CardAnswer, PlaybookCard } from "../../../lib/argusDo";

const BTN = "inline-flex min-h-[36px] items-center justify-center gap-1 rounded-md border px-3 py-1.5 text-[13px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50";
const PLAIN = `${BTN} border-slate-300 bg-white text-slate-800 hover:bg-slate-50`;
const FIELD = "mt-0.5 w-full rounded-md border border-slate-300 px-2 py-1.5 text-[14px] disabled:bg-slate-50";

export interface PlaybookCardProps {
  card: PlaybookCard;
  /** The owner's words when this card was answered (here, or before on another screen). */
  answered?: { words: string; sending: boolean } | null;
  busy?: boolean;
  onAnswer: (cardId: string, answer: CardAnswer, words: string) => void;
  onOpen?: (href: string) => void;
}

function Dark({ children, onClick, disabled, ...rest }: { children: React.ReactNode; onClick: () => void; disabled?: boolean } & Record<`data-${string}`, string | boolean | undefined>) {
  const accent = productColor("argus");
  return <button type="button" onClick={onClick} disabled={disabled} className={BTN} style={{ background: accent, borderColor: accent, color: textOnColor(accent) }} {...rest}>{children}</button>;
}

function Quote({ children }: { children: React.ReactNode }) {
  return <p className="mt-1.5 rounded-md border-l-4 border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[12px] italic text-slate-700" data-card-quote>{children}</p>;
}

/** The size/form fields, typed in place, sent together. */
function useValues(card: PlaybookCard) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(card.fields.map((f) => [f.key, f.value])));
  return { values, set: (k: string, v: string) => setValues((x) => ({ ...x, [k]: v })) };
}

export function PlaybookCardView({ card, answered = null, busy = false, onAnswer, onOpen }: PlaybookCardProps) {
  const titleId = useId();
  const navigate = useNavigate();
  const accent = productColor("argus");
  const spent = !!answered;
  const off = busy || spent;
  const send = (answer: CardAnswer, words: string) => { if (!off) onAnswer(card.id, answer, words); };
  const w = card.words;
  const { values, set } = useValues(card);
  const [picked, setPicked] = useState<string | null>(card.picked);
  const [writing, setWriting] = useState<string | null>(null);
  const [own, setOwn] = useState<Record<string, string>>({ intro: "", included: "", terms: "" });
  const [save, setSave] = useState<Record<string, boolean>>(() => Object.fromEntries(card.items.filter((i) => i.status === "written").map((i) => [i.offeringId, i.save])));
  const [addOn, setAddOn] = useState(false);

  const body = (() => {
    switch (card.kind) {
      case "customer_pick":
        return (
          <div className="mt-2 grid gap-1.5" role="list" data-card-options>
            {card.options.map((o) => (
              <button key={o.id} type="button" role="listitem" disabled={off} onClick={() => send({ pick: o.id }, o.title)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-[13px] disabled:cursor-not-allowed ${card.picked === o.id ? "border-2 bg-white" : "border-slate-200 bg-white hover:bg-slate-50"}`}
                style={card.picked === o.id ? { borderColor: accent } : undefined} aria-pressed={card.picked === o.id} data-card-option>
                <span className="min-w-0"><b className="block text-slate-900">{o.title}</b>{o.detail && <small className="block text-[11px] text-slate-600">{o.detail}</small>}</span>
                {card.picked === o.id && <Check className={`h-4 w-4 flex-shrink-0 ${TONE.ok.icon}`} aria-label="Picked for you" />}
              </button>
            ))}
            <button type="button" disabled={off} onClick={() => send({ pick: "someone_else" }, w.someoneElse || "Someone else")} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-[13px] hover:bg-slate-50 disabled:cursor-not-allowed" data-card-someone-else>
              {w.someoneElse || "Someone else"}
            </button>
          </div>
        );
      case "customer_form":
      case "sizes": {
        const sizes = card.kind === "sizes";
        return (
          <form className="mt-2" onSubmit={(e) => { e.preventDefault(); sizes ? send({ sizes: values }, card.fields.map((f) => `${f.label}: ${values[f.key] || ""}`).join(", ")) : send({ ...values, name: values.name, contact: values.contact, address: values.address }, `${w.add || "Add them"}`); }} data-card-form>
            <div className={sizes ? "grid grid-cols-2 gap-2" : "grid gap-2"}>
              {card.fields.map((f) => (
                <label key={f.key} className="block text-[11px] font-semibold text-slate-700">
                  {f.label}
                  <input className={FIELD} value={values[f.key] || ""} disabled={off} inputMode={sizes ? "decimal" : f.key === "contact" ? "email" : undefined}
                    onChange={(e) => set(f.key, e.target.value)} data-card-field={f.key} />
                </label>
              ))}
            </div>
            {card.problem && <p className={`mt-1.5 text-[12px] font-semibold ${TONE.warn.text}`} role="alert" data-card-problem>{card.problem}</p>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="submit" disabled={off} className={BTN} style={{ background: accent, borderColor: accent, color: textOnColor(accent) }} data-card-go>{sizes ? w.use || "Use these" : w.add || "Add them"}</button>
              {sizes
                ? <button type="button" disabled={off} onClick={() => send({ map: true }, w.map || "Measure on the map instead")} className={PLAIN} data-card-map>{w.map || "Measure on the map instead"}</button>
                : <button type="button" disabled={off} onClick={() => send({ notNow: true }, w.notNow || "Not now")} className={PLAIN} data-card-not-now>{w.notNow || "Not now"}</button>}
            </div>
          </form>
        );
      }
      case "measured":
        return (
          <>
            {card.quote && <Quote>{card.quote}</Quote>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Dark disabled={off} onClick={() => send({ use: true }, w.use || "Use it")} data-card-use>{w.use || "Use it"}</Dark>
              <button type="button" disabled={off} onClick={() => send({ type: true }, w.type || "Type the sizes")} className={PLAIN} data-card-type>{w.type || "Type the sizes"}</button>
              <button type="button" disabled={off} onClick={() => send({ map: true }, w.map || "Measure it on the map")} className={PLAIN} data-card-map>{w.map || "Measure it on the map"}</button>
            </div>
          </>
        );
      case "map": {
        const m = card.map;
        const openMap = () => {
          if (!m) return;
          onOpen?.(m.route);
          navigate(`${m.route}?map=new`, { state: { preset: { contact: m.contactId ? { contactId: m.contactId, name: m.contactName || "" } : null, address: m.address } } });
        };
        return (
          <>
            {card.note && <p className={`mt-1 text-[12px] ${TONE.warn.text}`} role="status" data-card-note>{card.note}</p>}
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Dark disabled={off || !m} onClick={openMap} data-card-measure><MapPin className="h-3.5 w-3.5" aria-hidden />{w.measure || "Measure it on the map"}</Dark>
              <button type="button" disabled={off} onClick={() => send({ saved: true }, w.saved || "I saved it")} className={PLAIN} data-card-saved>{w.saved || "I saved it"}</button>
              <button type="button" disabled={off} onClick={() => send({ type: true }, w.type || "Type the sizes")} className={PLAIN} data-card-type>{w.type || "Type the sizes"}</button>
            </div>
          </>
        );
      }
      case "template":
        return (
          <>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Templates" data-card-templates>
              {card.options.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={picked === o.id} disabled={off} onClick={() => setPicked(o.id)}
                  className={`flex w-24 flex-shrink-0 flex-col items-center gap-1 rounded-lg border px-2 py-2 text-[11px] font-semibold text-slate-800 disabled:cursor-not-allowed ${picked === o.id ? "border-2 bg-white" : "border-slate-200 bg-white"}`}
                  style={picked === o.id ? { borderColor: accent } : undefined} data-card-template>
                  <i className="block h-10 w-full rounded bg-slate-100" aria-hidden />{o.title}
                </button>
              ))}
            </div>
            {card.theme && <p className="mt-1 text-[11px] text-slate-600" data-card-theme>{card.theme}</p>}
            <div className="mt-2">
              <Dark disabled={off || !picked} onClick={() => send({ templateId: picked }, card.options.find((o) => o.id === picked)?.title || "This template")} data-card-use>{w.use || "Use this template"}</Dark>
            </div>
          </>
        );
      case "words":
        return (
          <>
            <div className="mt-1 space-y-2.5" data-card-words>
              {card.items.map((i) => (
                <div key={i.offeringId} data-card-words-item={i.status}>
                  <div className="text-[13px]"><b>{i.name}</b>: {i.status === "standard" ? <>your standard text <Check className={`inline h-3.5 w-3.5 ${TONE.ok.icon}`} aria-label="saved" /></> : i.status === "written" ? (i.from === "ai" ? "written with AI" : "your words") : "no standard text yet."}</div>
                  {i.quote && <Quote>{i.quote}</Quote>}
                  {i.status === "none" && writing !== i.offeringId && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Dark disabled={off} onClick={() => send({ write: i.offeringId, by: "ai" }, `${w.writeAi || "Write it with AI"}: ${i.name}`)} data-card-write-ai>{w.writeAi || "Write it with AI"}</Dark>
                      <button type="button" disabled={off} onClick={() => setWriting(i.offeringId)} className={PLAIN} data-card-write-own>{w.writeOwn || "I'll write it"}</button>
                    </div>
                  )}
                  {writing === i.offeringId && (
                    <form className="mt-1.5 grid gap-1.5" onSubmit={(e) => { e.preventDefault(); send({ write: i.offeringId, by: "owner", text: own }, `${w.writeOwn || "I'll write it"}: ${i.name}`); }} data-card-own>
                      {(["intro", "included", "terms"] as const).map((k) => (
                        <label key={k} className="block text-[11px] font-semibold text-slate-700">
                          {k === "intro" ? "Intro" : k === "included" ? "What's included" : "Terms"}
                          <textarea rows={k === "intro" ? 3 : 2} className={FIELD} value={own[k]} disabled={off} onChange={(e) => setOwn((x) => ({ ...x, [k]: e.target.value }))} data-card-own-field={k} />
                        </label>
                      ))}
                      <div className="flex flex-wrap gap-1.5">
                        <button type="submit" disabled={off || !(own.intro.trim() || own.included.trim() || own.terms.trim())} className={BTN} style={{ background: accent, borderColor: accent, color: textOnColor(accent) }} data-card-own-go>Use my words</button>
                        <button type="button" onClick={() => setWriting(null)} className={PLAIN}>Cancel</button>
                      </div>
                    </form>
                  )}
                  {i.status === "written" && (
                    <label className="mt-1 flex items-center gap-1.5 text-[12px] text-slate-700">
                      <input type="checkbox" checked={save[i.offeringId] !== false} disabled={off} onChange={(e) => setSave((x) => ({ ...x, [i.offeringId]: e.target.checked }))} data-card-save={i.offeringId} />
                      {i.saveLabel}
                    </label>
                  )}
                </div>
              ))}
            </div>
            {card.problem && <p className={`mt-1.5 text-[12px] font-semibold ${TONE.warn.text}`} role="alert" data-card-problem>{card.problem}</p>}
            <div className="mt-2">
              <Dark disabled={off} onClick={() => send({ use: true, save }, w.use || "Use these words")} data-card-use>{w.use || "Use these words"}</Dark>
            </div>
          </>
        );
      case "draft":
        return (
          <>
            <table className="mt-1.5 w-full text-[12px]" data-card-lines>
              <tbody>
                {card.lines.map((l, i) => <tr key={i} className="border-b border-slate-100"><td className="py-1 pr-2">{l.label}</td><td className="py-1 text-right tabular-nums">{l.amount}</td></tr>)}
                {card.suggestion && (
                  <tr className="border-b border-slate-100" data-card-suggestion>
                    <td className="py-1 pr-2">
                      <label className="flex items-center gap-1.5">
                        <input type="checkbox" checked={addOn} disabled={off} onChange={(e) => { setAddOn(e.target.checked); if (e.target.checked) send({ addOn: true }, card.suggestion!.label.replace(/^Also add\?\s*/, "Also add ")); }} data-card-add-on />
                        {card.suggestion.label}
                      </label>
                    </td>
                    <td className="py-1 text-right tabular-nums text-slate-600">{card.suggestion.amount}</td>
                  </tr>
                )}
                {card.totals.map((t, i) => <tr key={`t${i}`} className="font-bold"><td className="py-1 pr-2">{t.label}</td><td className="py-1 text-right tabular-nums">{t.amount}</td></tr>)}
              </tbody>
            </table>
            {card.priceNeeded && (
              <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[12px] text-amber-900" role="status" data-card-price-needed>
                <b>{card.priceNeeded}</b>{card.priceNote ? <span className="block">{card.priceNote}</span> : null}
              </div>
            )}
            {card.detailsNeeded && (
              <div className="mt-2 rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[12px] text-amber-900" role="status" data-card-details-needed>
                <b>{card.detailsNeeded}</b>{card.note ? <span className="block">{card.note}</span> : null}
              </div>
            )}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {card.detailsNeeded
                ? <Dark disabled={off} onClick={() => send({ finish: true }, w.finish || "Finish the customer")} data-card-finish>{w.finish || "Finish the customer"}</Dark>
                : card.priceNeeded
                  ? null
                  : <Dark disabled={off} onClick={() => send({ review: true }, w.review || "Review and send")} data-card-review>{w.review || "Review and send"}</Dark>}
              {card.open && (
                <Link to={card.open.href} onClick={() => onOpen?.(card.open!.href)} className={PLAIN} data-card-open>
                  <ExternalLink className="h-3 w-3" aria-hidden />{card.open.label}
                </Link>
              )}
            </div>
            {card.usage && <p className="mt-1.5 text-[11px] text-slate-600" data-card-usage>{card.usage}</p>}
          </>
        );
      default:
        return null;
    }
  })();

  return (
    <div role="group" aria-labelledby={titleId} data-do-card={card.kind} data-tour={`argus-do-card-${card.kind}`}
      className={`w-full rounded-xl border bg-white px-3 py-2.5 text-[13px] text-slate-800 ${spent ? "opacity-80" : ""}`} style={{ borderColor: spent ? undefined : accent }}>
      {card.lead && <p id={titleId} className="font-semibold text-slate-900">{card.lead}</p>}
      {body}
      {answered?.sending && <p className="mt-1.5 text-[11px] font-semibold text-slate-600" role="status" data-card-answered>Sending your answer...</p>}
    </div>
  );
}

export default PlaybookCardView;
