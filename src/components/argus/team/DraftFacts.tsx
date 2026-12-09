// DraftFacts - the business facts a draft relies on, beside its preview (agent output r4, 9 Dec 2026, Codex r10 agent-suggestions
// trust 2: a post said the fall aeration special was removed for not being an approved offer, yet still mentioned "Free spring yard
// check", and nothing on the screen said whether that offer is allowed). Says what was KEPT from the allowed offers, which offers,
// services and area the post may use, what the saved version means, and a draft written for another season than its plan piece.
// Words come from the server's row (ARION lib/contentAgent/ownerNotes.js); nothing is worked out here.
import { Link } from "react-router-dom";
import { YOUR_BUSINESS_ROUTE, briefVersionWords, type BriefCited } from "../../../lib/team";
import type { AgentActivityRow } from "../../agents/types";

const LINE = "text-[11px] text-slate-700";

export function DraftFacts({ row }: { row: Pick<AgentActivityRow, "detail" | "brief_cited"> }) {
  const d = row.detail;
  const facts = d?.business_facts || null;
  const season = d?.season_note || null;
  const kept = d?.offers_note || null;
  if (!facts && !season && !kept) return null;
  const version = facts ? briefVersionWords(row.brief_cited as BriefCited | null | undefined, facts.version) : null;
  const shown = (list: string[], none: string) => (list.length ? list.join(", ") : none);
  return (
    <div className="mt-1 space-y-1" data-draft-facts>
      {season && <p className="rounded bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-900 ring-1 ring-amber-200" data-season-note>{season}</p>}
      {kept && <p className="text-[11px] font-semibold text-emerald-800" data-offers-kept>{kept}</p>}
      {facts && (
        <div className="rounded-md bg-slate-50 px-2 py-1.5 ring-1 ring-slate-200" data-business-facts>
          <p className="text-[11px] font-semibold text-slate-800">What this draft may rely on, from your business details</p>
          <dl className="mt-0.5 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-2 gap-y-0.5">
            <dt className={`${LINE} font-semibold`}>Offers</dt><dd className={LINE} data-facts-offers>{shown(facts.offers, "None allowed, so it may offer nothing free or discounted")}</dd>
            <dt className={`${LINE} font-semibold`}>Services</dt><dd className={LINE} data-facts-services>{shown(facts.services, "None saved")}</dd>
            <dt className={`${LINE} font-semibold`}>Area</dt><dd className={LINE} data-facts-area>{shown(facts.area, "Not saved")}</dd>
          </dl>
          {version && <p className="mt-0.5 text-[11px] text-slate-600" data-facts-version>{version}</p>}
          <Link to={YOUR_BUSINESS_ROUTE} className="text-[11px] font-semibold text-violet-700 underline">Change them on Your business</Link>
        </div>
      )}
    </div>
  );
}

export default DraftFacts;
