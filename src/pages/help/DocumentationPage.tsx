// /app/help/docs/<group>[/<section>] - one How To guide (Brandon, 1 Nov 2026: "THE
// HELP SCREEN WAS APPROVED FOR A HOW TO READ THROUGH WITH THE STEPS AND THOSE SHOULD
// FOLLOW THE SAME STEPS THE TOUR DOES JUST WRITTEN OUT FOR EACH SECTION").
//
//   /app/help                          every walkthrough and its sections (HelpPage.tsx)
//   /app/help/docs                     redirects to /app/help
//   /app/help/docs/<group>             the full walkthrough as one guide
//   /app/help/docs/<group>/<section>   one section as its own guide
//
// The words are generated from the walkthrough's own steps (help/helpDocs.ts), so the
// guide and the Tour say the same thing. Read it links (the header's Help dropdown,
// Search, Ask ARGUS) come here.
import { Link, Navigate, useParams } from "react-router-dom";
import { ChevronLeft, MousePointerClick, Play } from "lucide-react";
import { launchJourneyStep } from "../../components/walkthroughs/walkthroughLaunchBus";
import { useHelpTree } from "../../help/useHelpTree";
import { useHelpIsOpen } from "../../help/useHelpBusiness";
import { DOCS_ROUTE, docRoute, findDoc, groupDoc, sectionDoc, type SectionDoc } from "../../help/helpDocs";
import type { HelpWalk } from "../../help/helpTree";
import { howToRoute } from "../../help/topics";

const LINK = "font-medium text-iadm-darkBlue underline hover:text-iadm-blue80";

function Back({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
      <ChevronLeft className="h-3.5 w-3.5" />
      {label}
    </Link>
  );
}

/** Take the Tour · Do it Self Guided: the same walkthrough, opened where this guide starts. */
function WalkLinks({ walk, scope }: { walk: HelpWalk; scope?: "section" }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
      <button type="button" onClick={() => launchJourneyStep(walk.tourStepId, "explain", scope)} className={`${LINK} inline-flex items-center gap-1`} data-doc-tour>
        <Play className="h-3 w-3" /> Take the Tour
      </button>
      {walk.selfStepId && (
        <button type="button" onClick={() => launchJourneyStep(walk.selfStepId!, "doIt", scope)} className={`${LINK} inline-flex items-center gap-1`} data-doc-self>
          <MousePointerClick className="h-3 w-3" /> Do it Self Guided
        </button>
      )}
    </div>
  );
}

/** One section's guide: each page, what it is, then the numbered steps. */
function SectionGuide({ doc, heading = "h2" }: { doc: SectionDoc; heading?: "h1" | "h2" }) {
  const H = heading;
  return (
    <section className="space-y-4" data-doc-section={`${doc.group.key}:${doc.section.label}`}>
      <div>
        <H className={H === "h1" ? "text-2xl font-semibold text-slate-900" : "text-lg font-semibold text-slate-900"}>
          {H === "h1" ? doc.section.label : <Link to={docRoute(doc.group.key, doc.section.label)} className="hover:underline">{doc.section.label}</Link>}
        </H>
        <WalkLinks walk={doc.section} scope="section" />
        {/* 17 Nov 2026: the Help topics of this section, each its own How To (pages/help/TopicHowTo.tsx). */}
        {doc.section.howTos.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500" data-doc-topics>
            {doc.section.howTos.map((t) => (
              <Link key={t.id} to={howToRoute(t.id)} className={LINK} data-doc-topic={t.id}>How To: {t.title}</Link>
            ))}
          </div>
        )}
      </div>
      {doc.pages.map((p) => (
        <div key={p.stepId} className="space-y-2" data-doc-page={p.stepId}>
          <h3 className="text-sm font-semibold text-slate-900">{p.heading}</h3>
          {p.path && <div className="text-xs text-slate-500">Where: {p.path.join(" → ")}</div>}
          <p className="text-sm text-slate-700">{p.about}</p>
          {p.steps.length > 0 && (
            <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
              {p.steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
          )}
          {p.doIt.length > 0 && (
            <>
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Do it yourself</div>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">
                {p.doIt.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </>
          )}
        </div>
      ))}
    </section>
  );
}

export default function DocumentationPage() {
  const { group: groupKey, section: slug } = useParams();
  const tree = useHelpTree();
  useHelpIsOpen();
  const wrap = "mx-auto max-w-3xl space-y-4 p-6";

  // The list of every guide is the Help page.
  if (!groupKey) return <Navigate to={DOCS_ROUTE} replace />;

  const found = findDoc(tree, groupKey, slug);
  if (!found) {
    return (
      <div className={wrap}>
        <Back to={DOCS_ROUTE} label="Help" />
        <p className="text-sm text-slate-700">That guide isn't here. Every guide is listed on Help.</p>
      </div>
    );
  }

  const { group, section } = found;
  return (
    <div className={wrap}>
      <Back to={section ? docRoute(group.key) : DOCS_ROUTE} label={section ? group.label : "Help"} />
      <article className="space-y-6 rounded-lg border bg-white px-6 py-5 leading-relaxed" data-doc={section ? `${group.key}:${section.label}` : group.key}>
        {section ? (
          <>
            <div className="text-xs text-slate-500">Help → How To → {group.label}</div>
            <SectionGuide doc={sectionDoc(group, section)} heading="h1" />
          </>
        ) : (
          <>
            <div>
              <div className="text-xs text-slate-500">Help → How To</div>
              <h1 className="text-2xl font-semibold text-slate-900">{group.label}: the full walkthrough</h1>
              <WalkLinks walk={group} />
            </div>
            {groupDoc(group).map((d) => <SectionGuide key={d.section.label} doc={d} />)}
          </>
        )}
      </article>
    </div>
  );
}
