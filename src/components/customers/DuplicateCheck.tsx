// DuplicateCheck — "This might already be in your records", inside the drawer above
// the buttons (scope 3.3). One box per match: who it is, the sentence, the buttons.
// A read-only look-up drew these; nothing is written until Save, and Save carries
// exactly the button pressed (lib/customers/duplicateModel.ts). "Open it" opens the
// record in a new tab so what was typed stays.
import {
  cardFor, answerOf, recordLink, quoteLink,
  type Answers, type AnswerId, type CustomerMatch,
} from "../../lib/customers/duplicateModel";
import { isBusinessContact, firstName } from "../../lib/customers/duplicateModel";
import type { AddProduct } from "../../lib/customers/addCustomerModel";

export function DuplicateCheck({ matches, answers, onAnswer, onQuoteAsHomeowner, product, typedName, accent }: {
  matches: CustomerMatch[];
  answers: Answers;
  onAnswer: (key: string, answer: AnswerId) => void;
  /** Codex r4: "Quote Casey as a homeowner": make them a homeowner customer too, save, and open the quote, in one press. */
  onQuoteAsHomeowner?: (key: string) => void;
  product: AddProduct;
  typedName: string;
  accent: string;
}) {
  if (!matches.length) return null;
  return (
    <div className="flex flex-col gap-2" data-testid="add-duplicate-check" role="group" aria-label="This might already be in your records">
      <div className="text-[12.5px] font-bold text-amber-800">This might already be in your records</div>
      {matches.map((m) => {
        const card = cardFor(m, { product, typedName });
        const chosen = answerOf(m, answers);
        return (
          <div key={card.key} data-testid={`add-dup-${m.case}`} data-slot={m.slot}
            className="flex flex-col gap-2 rounded-[10px] border border-amber-700 bg-amber-50 p-2.5 text-[12.5px] text-slate-900">
            <b className="text-amber-800">{card.heading}</b>
            <div className="rounded-lg border border-slate-200 bg-white p-2">
              <b>{card.who}</b>
              {card.whoDetail && <><br /><span className="text-slate-500">{card.whoDetail}</span></>}
            </div>
            <div>{card.sentence}</div>
            <div className="flex flex-wrap items-center gap-2">
              {isBusinessContact(m, product) && onQuoteAsHomeowner && (
                <button type="button" data-testid="add-dup-quote-homeowner" onClick={() => onQuoteAsHomeowner(card.key)}
                  className="rounded-md px-2.5 py-1 text-[12px] font-semibold text-white" style={{ background: accent }}>
                  Quote {firstName(m.name)} as a homeowner
                </button>
              )}
              {quoteLink(m, product) && (
                <a data-testid="add-dup-start-quote" href={quoteLink(m, product) as string}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-800 no-underline">
                  {isBusinessContact(m, product) ? `Quote ${m.business} (business)` : "Start a quote"}
                </a>
              )}
              {card.buttons.map((b) => {
                if (b.id === "open") {
                  return (
                    <a key={b.id} href={recordLink(m, product)} target="_blank" rel="noreferrer"
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[12px] font-semibold text-slate-800 no-underline">
                      {b.label}
                    </a>
                  );
                }
                const on = chosen === b.id;
                return (
                  <button key={b.id} type="button" aria-pressed={on} data-testid={`add-dup-${m.case}-${b.id}`}
                    onClick={() => onAnswer(card.key, b.id as AnswerId)}
                    className="rounded-md border px-2.5 py-1 text-[12px] font-semibold"
                    style={on ? { background: accent, borderColor: accent, color: "#fff" } : { background: "#fff", borderColor: "#CBD5E1", color: "#0B1C24" }}>
                    {on ? "✓ " : ""}{b.label}
                  </button>
                );
              })}
            </div>
            <div className="text-[12px] text-slate-500">{card.note}</div>
          </div>
        );
      })}
    </div>
  );
}
