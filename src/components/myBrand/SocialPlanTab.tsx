// SocialPlanTab - Social Hub > Plan (IDA runs your social media, approved by Brandon 16 Nov 2026,
// question 2: "Add the Plan tab. One document, two doors"). It is the SAME document as Settings > IDA >
// Agents > ARION - Social > Playbook: read from platform-api (GET /me/team/arion.social/knowledge), shown
// under the plan's twelve headings. Edit opens the existing Playbook editor (RoleKnowledgeModal: every
// save a version in History); Change it with IDA opens the plan chat in Ask IDA; History lists the
// versions. Under it, the month's topic list stays (question 4: Plan next month, Write these drafts).
// Post style (7 Dec 2026, Brandon: "update IDA that these are the types of posts I want"): one line saying what this
// business's posts look like (infographics by default), read from arion-api GET /arion/social-style; left out when it
// cannot be read. It is changed in the plan's own words, like everything else about how IDA works.
import { useCallback, useEffect, useState } from "react";
import { History, MessageSquare, Pencil } from "lucide-react";
import { useAgentKnowledge } from "../../hooks/useAgentKnowledge";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { historyOf, type RoleKnowledge } from "../../lib/agentKnowledge";
import { openAskArgus } from "../../lib/askArgusOpen";
import { CHANGE_SOCIAL_PLAN_ASK, PLAN_SOCIAL_START } from "../../lib/argusDo";
import { CHANGE_WITH_IDA, PLAN_WITH_IDA, POST_STYLE_CHANGE, POST_STYLE_LABEL, planSections, planVersionLine, tableOf, type PostStyle } from "../../lib/socialHub";
import { RoleKnowledgeModal } from "../argus/knowledge/RoleKnowledgeModal";
import { ContentPlanPanel } from "../argus/knowledge/ContentPlanPanel";
import { IDA_ACCENT } from "../ida/IdaParts";
import { textOnColor } from "../../config/productTheme";

const ROLE = "arion.social";
const BTN = "inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";

/** A section's words; a table in them (the Series) is drawn as a table (mockup section 2). */
function SectionWords({ text }: { text: string }) {
  const t = tableOf(text);
  if (!t) return <>{text}</>;
  return (
    <>
      {t.before && <span className="block">{t.before}</span>}
      <div className="my-1 overflow-x-auto">
        <table className="min-w-full text-left text-xs" data-social-plan-table>
          <thead><tr>{t.head.map((h, i) => <th key={i} className="border-b border-slate-200 px-2 py-1 font-semibold text-slate-600">{h}</th>)}</tr></thead>
          <tbody>{t.rows.map((r, i) => <tr key={i} className="align-top">{r.map((c, j) => <td key={j} className={`border-b border-slate-100 px-2 py-1 ${j === 0 ? "font-semibold text-slate-900" : "text-slate-800"}`}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {t.after && <span className="block">{t.after}</span>}
    </>
  );
}

export function SocialPlanTab({ businessName, onOpenDrafts }: { businessName?: string | null; onOpenDrafts: () => void }) {
  const api = useAgentKnowledge();
  const [data, setData] = useState<RoleKnowledge | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editor, setEditor] = useState<false | "edit" | "history">(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [style, setStyle] = useState<PostStyle | null>(null);

  const load = useCallback(async () => {
    if (!api.ready) return;
    setError(null);
    try { setData(await api.knowledge(ROLE)); } catch (err) { setError(apiErrorMessage(err) || "Your Social plan could not be read just now."); }
    // The post style is one more line, never a reason the plan does not show.
    try { setStyle(await api.socialStyle()); } catch { setStyle(null); }
  }, [api]);
  useEffect(() => { void load(); }, [load]);

  const doc = data?.playbook.active || null;
  const sections = doc ? planSections(doc.body_md) : [];
  const versions = data ? historyOf(data.history, "playbook").length : 0;

  return (
    <div className="space-y-4" data-social-plan data-tour="social-plan-tab">
      {error && <p className="rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700" role="alert">{error}</p>}
      {notice && <p className="rounded border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-800" role="status">{notice}</p>}
      {!data && !error && <p className="text-xs text-slate-500" role="status">Reading your Social plan...</p>}
      {data && !doc && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700" data-social-plan-empty>
          {/* D-TOUR-DP-STOP113-SOCIAL-PLAN-CONTRADICTS (29 Nov 2026): "No Social plan yet." sat above this month's topic list
              ("December 2026: 2 of 2 written so far"). They are two things: the Social plan is the standing document; the month's
              topics, below, are planned month by month. The words now say which one is missing. */}
          <p className="font-semibold text-slate-900">Your Social plan is not written yet.</p>
          <p className="mt-1 text-xs">It is the standing plan IDA reads before every draft: who your posts are for, what social should do, the series, reels and posts. The month's topics below are a separate list, planned month by month. Talk the plan through with IDA; IDA saves it here only when you say so.</p>
          <button type="button" onClick={() => openAskArgus({ newChat: true, message: PLAN_SOCIAL_START })} className="mt-3 inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold" style={{ background: IDA_ACCENT, color: textOnColor(IDA_ACCENT) }} data-social-plan-start>
            <MessageSquare className="h-3.5 w-3.5" aria-hidden />{PLAN_WITH_IDA}
          </button>
        </div>
      )}
      {doc && (
        <section className="rounded-xl border border-slate-200 bg-white p-4" aria-labelledby="social-plan-head">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 id="social-plan-head" className="text-base font-bold text-slate-900">Social plan{businessName ? ` · ${businessName}` : ""}</h2>
              <p className="text-xs text-slate-600" data-social-plan-version>{planVersionLine(doc)}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button type="button" onClick={() => openAskArgus({ newChat: true, message: CHANGE_SOCIAL_PLAN_ASK })} className={BTN} data-social-plan-ida data-tour="social-plan-change-ida"><MessageSquare className="h-3.5 w-3.5" aria-hidden />{CHANGE_WITH_IDA}</button>
              <button type="button" onClick={() => setEditor("edit")} className={BTN} data-social-plan-edit data-tour="social-plan-edit"><Pencil className="h-3.5 w-3.5" aria-hidden />Edit</button>
              <button type="button" onClick={() => setEditor("history")} className={BTN} data-social-plan-history><History className="h-3.5 w-3.5" aria-hidden />History ({versions})</button>
            </div>
          </div>
          <dl className="mt-3 divide-y divide-slate-100 [container-type:inline-size]" data-tour="social-plan-headings">
            {sections.map((s) => (
              <div key={s.heading} className="grid gap-1 py-2 [@container(min-width:480px)]:grid-cols-[10rem_1fr] [@container(min-width:480px)]:gap-3" data-social-plan-section={s.heading}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{s.heading}</dt>
                <dd className="min-w-0 whitespace-pre-line break-words text-sm text-slate-800"><SectionWords text={s.text} /></dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-[11px] text-slate-500">The headings are the same for every business; the words under them are yours. Days and times are written as you said them, and Social Media's switch stays as you set it.</p>
        </section>
      )}
      {style && (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800" data-social-post-style={style.style} data-tour="social-post-style">
          <span className="mr-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{POST_STYLE_LABEL}</span>
          {style.words} <span className="text-xs text-slate-500">{POST_STYLE_CHANGE}</span>
        </p>
      )}
      {/* The month's topic list stays (question 4): Plan next month, then Write these drafts. */}
      <ContentPlanPanel role={ROLE} roleName="Social Media" onOpenNeedsYou={onOpenDrafts} onSetUp={() => openAskArgus({ newChat: true, message: PLAN_SOCIAL_START })} setUpLabel={PLAN_WITH_IDA} />
      {editor && (
        <RoleKnowledgeModal role={ROLE} roleName="Social Media" initialTab="playbook" onClose={() => { setEditor(false); void load(); }} onNotice={setNotice} />
      )}
    </div>
  );
}

export default SocialPlanTab;
