// TopicHowTo - a Help topic's own How To at /app/help/<topic id> (D-HOWTO-TOPIC-SECTIONS-NOT-SHOWN,
// 17 Nov 2026). Every topic in help/howto/<id>.ts carries its How To as `sections` (headings, plain
// paragraphs, numbered steps with the real menu path); until now nothing drew them: Read it opened the
// generated page of the section the topic sits in (plan limits opened Invoicing & Administration > Team).
// The approved mockups name these How Tos (MOCKUP_PLAN_LIMITS_2026-11-16: "a How To 'When you reach a
// plan limit'"), and IDA Basic answers from the same sections, so the page a person reads and the answer
// IDA gives are one text.
//
// The page: Help → How To → <group>, the title, minutes and the day it was updated, the high-level answer,
// Take the Tour | Do it Self Guided | Open <page>, every section in order, and the walkthrough section it
// belongs to (its generated guide, help/helpDocs.ts), so nothing the 1 Nov guides showed is lost.
// PURE drawing: the topic, its walkthrough and the launcher come in, so a test can draw it.
import { Link } from "react-router-dom";
import { ChevronLeft, ExternalLink, MousePointerClick, Play } from "lucide-react";
import { DOCS_ROUTE } from "../../help/helpDocs";
import { topicAnswer, updatedWords, type HelpTopic } from "../../help/topics";
import type { TopicMode } from "../../components/walkthroughs/walkthroughLaunchBus";

const LINK = "font-medium text-iadm-darkBlue underline hover:text-iadm-blue80";

/** "When you reach a plan limit" -> "when-you-reach-a-plan-limit" (the IDA Basic section ids use the same). */
export function howToSectionSlug(heading: string): string {
  return heading.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function TopicHowTo({ topic, walk, onTopic }: {
  topic: HelpTopic;
  /** The walkthrough section the topic sits in, or null. */
  walk: { groupLabel: string; sectionLabel: string; route: string } | null;
  onTopic: (topicId: string, mode: TopicMode) => void;
}) {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <Link to={DOCS_ROUTE} className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
        <ChevronLeft className="h-3.5 w-3.5" />
        Help
      </Link>
      <article className="space-y-5 rounded-lg border bg-white px-6 py-5 leading-relaxed" data-howto-topic={topic.id}>
        <div>
          <div className="text-xs text-slate-500">Help → How To{walk ? ` → ${walk.groupLabel}` : ""}</div>
          <h1 className="text-2xl font-semibold text-slate-900">{topic.title}</h1>
          <div className="mt-0.5 text-xs text-slate-500">About {topic.minutes} {topic.minutes === 1 ? "minute" : "minutes"} · Updated {updatedWords(topic.updated)}</div>
          <p className="mt-2 text-sm text-slate-700" data-howto-answer>{topicAnswer(topic)}</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            {topic.tour.length > 0 && (
              <button type="button" onClick={() => onTopic(topic.id, "tour")} className={`${LINK} inline-flex items-center gap-1`} data-howto-tour>
                <Play className="h-3 w-3" /> Take the Tour
              </button>
            )}
            {topic.selfGuided.length > 0 && (
              <button type="button" onClick={() => onTopic(topic.id, "self")} className={`${LINK} inline-flex items-center gap-1`} data-howto-self>
                <MousePointerClick className="h-3 w-3" /> Do it Self Guided
              </button>
            )}
            <Link to={topic.open.route} className={`${LINK} inline-flex items-center gap-1`} data-howto-open>
              <ExternalLink className="h-3 w-3" /> {topic.open.label}
            </Link>
          </div>
        </div>
        {topic.sections.map((s) => (
          <section key={s.heading} id={howToSectionSlug(s.heading)} className="space-y-2" data-howto-section={s.heading}>
            <h2 className="text-lg font-semibold text-slate-900">{s.heading}</h2>
            {(s.text || []).map((t, i) => <p key={i} className="text-sm text-slate-700">{t}</p>)}
            {s.steps && s.steps.length > 0 && (
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
                {s.steps.map((t, i) => <li key={i}>{t}</li>)}
              </ol>
            )}
          </section>
        ))}
        {walk && (
          <p className="border-t pt-3 text-xs text-slate-500" data-howto-walk>
            Part of the walkthrough: <Link to={walk.route} className={LINK}>{walk.groupLabel} → {walk.sectionLabel}</Link>
          </p>
        )}
      </article>
    </div>
  );
}
