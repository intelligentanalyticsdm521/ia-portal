// /app/help/docs - Documentation, a page of its own (Brandon, 1 Nov 2026: "I approved
// us having a separate page where all the documentation lived ... the plain language
// each it's own page so that we could call the step by step walkthrough if they just
// wanted to read it instead of doing the tour or walkthrough").
//
//   /app/help/docs                     every walkthrough and its sections, each a link
//   /app/help/docs/<group>             the full walkthrough as one guide
//   /app/help/docs/<group>/<section>   one section as its own guide
//
// The words are generated from the walkthrough's own steps (help/helpDocs.ts), so the
// guide and the Tour say the same thing. Help's "Read it instead" links come here.
import { Link, useParams } from "react-router-dom";
import { ChevronLeft, MousePointerClick, Play } from "lucide-react";
import { launchJourneyStep } from "../../components/walkthroughs/walkthroughLaunchBus";
import { useHelpTree } from "../../help/useHelpTree";
import { DOCS_ROUTE, docRoute, findDoc, groupDoc, sectionDoc, type SectionDoc } from "../../help/helpDocs";
import type { HelpWalk } from "../../help/helpTree";

const LINK = "font-medium text-sky-700 underline hover:text-sky-900";

function Back({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
      <ChevronLeft className="h-3.5 w-3.5" />
      {label}
    </Link>
  );
}

/** Take the Tour · Do it Self Guided: the same walkthrough, opened where this guide starts. */
function WalkLinks({ walk }: { walk: HelpWalk }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
      <button type="button" onClick={() => launchJourneyStep(walk.tourStepId, "explain")} className={`${LINK} inline-flex items-center gap-1`} data-doc-tour>
        <Play className="h-3 w-3" /> Take the Tour
      </button>
      {walk.selfStepId && (
        <button type="button" onClick={() => launchJourneyStep(walk.selfStepId!, "doIt")} className={`${LINK} inline-flex items-center gap-1`} data-doc-self>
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
        <WalkLinks walk={doc.section} />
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
  const wrap = "mx-auto max-w-3xl space-y-4 p-6";

  // The list of every guide.
  if (!groupKey) {
    return (
      <div className={wrap}>
        <Back to="/app/help" label="Help" />
        <section className="rounded-lg border bg-white p-5">
          <h1 className="text-2xl font-semibold text-slate-900">Documentation</h1>
          <p className="mt-1 text-sm text-slate-600">
            Every walkthrough as a plain, step-by-step guide, for when you would rather read it than take the
            Tour or the Self Guided walk. Each section has its own page.
          </p>
        </section>
        <div className="divide-y rounded-lg border bg-white" data-docs-index>
          {tree.map((g) => (
            <div key={g.key} className="px-4 py-3" data-doc-group={g.key}>
              <Link to={docRoute(g.key)} className="text-sm font-semibold text-slate-900 hover:underline">{g.label}</Link>
              <span className="ml-2 text-xs text-slate-500">Full walkthrough</span>
              <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {g.sections.map((s) => (
                  <li key={s.label}><Link to={docRoute(g.key, s.label)} className={LINK}>{s.label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const found = findDoc(tree, groupKey, slug);
  if (!found) {
    return (
      <div className={wrap}>
        <Back to={DOCS_ROUTE} label="Documentation" />
        <p className="text-sm text-slate-700">That guide isn't here. Every guide is listed on the Documentation page.</p>
      </div>
    );
  }

  const { group, section } = found;
  return (
    <div className={wrap}>
      <Back to={section ? docRoute(group.key) : DOCS_ROUTE} label={section ? group.label : "Documentation"} />
      <article className="space-y-6 rounded-lg border bg-white px-6 py-5 leading-relaxed" data-doc={section ? `${group.key}:${section.label}` : group.key}>
        {section ? (
          <>
            <div className="text-xs text-slate-500">Documentation → {group.label}</div>
            <SectionGuide doc={sectionDoc(group, section)} heading="h1" />
          </>
        ) : (
          <>
            <div>
              <div className="text-xs text-slate-500">Documentation</div>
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
