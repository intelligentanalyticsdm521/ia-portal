// /app/help/:topicId — a How To: the full walkthrough of one Help topic as a
// plain document (scope SCOPE_HELP_TOURS_HOWTO_ARGUS_2026-10-31, Brandon's
// approved mockup help_model_argus_answer_and_howto_v1: "Help → SPARK → How To",
// the title, "About N minutes · Updated <date> · Take the Tour · Do it Self
// Guided", then the sections). It is also the script for the short videos.
//
// The words live in help/howto/<topic>.ts; Ask ARGUS's How To button and the
// Help page's How To open this page.
import { Link, useParams } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { launchHelpTopic } from "../../components/walkthroughs/walkthroughLaunchBus";
import { HELP_GROUPS, topicById, updatedWords } from "../../help/topics";

export default function HowToPage() {
  const { topicId } = useParams();
  const topic = topicById(topicId);

  if (!topic) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 p-6">
        <Link to="/app/help" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          Help
        </Link>
        <p className="text-sm text-slate-700">That How To isn't here. Every topic is listed on the Help page.</p>
      </div>
    );
  }

  const group = HELP_GROUPS.find((g) => g.key === topic.group);
  const link = "font-medium text-sky-700 underline hover:text-sky-900";

  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <Link to="/app/help" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
        <ChevronLeft className="h-3.5 w-3.5" />
        Help
      </Link>

      <article className="rounded-lg border bg-white px-6 py-5 leading-relaxed" data-howto={topic.id}>
        <div className="text-xs text-slate-500" data-howto-crumb>
          <Link to="/app/help" className="hover:underline">Help</Link> → {group?.label || "Help"} → How To
        </div>
        <h1 className="mt-1 text-xl font-semibold text-slate-900">{topic.title}</h1>
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500" data-howto-meta>
          <span>About {topic.minutes} minutes</span>
          <span aria-hidden="true">·</span>
          <span>Updated {updatedWords(topic.updated)}</span>
          <span aria-hidden="true">·</span>
          {/* topicId, not topic.id: a merged topic's old address opens the Tour on its own section. */}
          <button type="button" onClick={() => launchHelpTopic(topicId || topic.id, "tour")} className={link} data-howto-tour>
            Take the Tour
          </button>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => launchHelpTopic(topicId || topic.id, "self")} className={link} data-howto-self>
            Do it Self Guided
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-slate-800">
          {topic.sections.map((sec) => (
            <section key={sec.heading}>
              <h2 className="font-semibold text-slate-900">{sec.heading}</h2>
              {(sec.text || []).map((p, i) => (
                <p key={i} className="mt-1">{p}</p>
              ))}
              {sec.steps && sec.steps.length > 0 && (
                <ol className="mt-1 list-decimal space-y-1 pl-5">
                  {sec.steps.map((st, i) => (
                    <li key={i}>{st}</li>
                  ))}
                </ol>
              )}
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
