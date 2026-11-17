// HowToIndex - the Help page's list (/app/help): the left rail's groups, each with its
// full walkthrough's How To, then each section's How To. PURE (the tree comes in), so a
// test can draw it; no launch buttons here (the header's Help dropdown launches).
// 17 Nov 2026 (D-HOWTO-TOPIC-SECTIONS-NOT-SHOWN): each group also lists its Help topics' own How Tos
// (/app/help/<topic id>, pages/help/TopicHowTo.tsx), so "Every How To" really lists every How To.
import { Link } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { docRoute } from "../../help/helpDocs";
import { howToRoute } from "../../help/topics";
import { railGroupColor } from "../../config/productTheme";
import type { HelpTreeGroup } from "../../help/helpTree";

/** The list itself: groups, then each group's sections, every one a How To link. */
export function HowToIndex({ tree }: { tree: HelpTreeGroup[] }) {
  return (
    <div className="divide-y divide-iadm-blueMid/60 rounded-lg border border-iadm-blueMid bg-white" data-docs-index data-tour="help-howtos">
      {tree.map((g) => (
        <section key={g.key} className="px-4 py-3" data-doc-group={g.key}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: railGroupColor(g.key) }} aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">{g.label}</h2>
            <Link to={docRoute(g.key)} className="inline-flex items-center gap-1 text-xs font-medium text-iadm-darkBlue underline hover:text-iadm-blue80" data-help-howto={g.key}>
              <BookOpen className="h-3 w-3" /> Full walkthrough
            </Link>
          </div>
          <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 pl-5 text-xs">
            {g.sections.map((s) => (
              <li key={s.label}>
                <Link to={docRoute(g.key, s.label)} className="font-medium text-iadm-darkBlue underline hover:text-iadm-blue80" data-help-howto={`${g.key}:${s.label}`}>
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
          {g.sections.some((s) => s.howTos.length > 0) && (
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1 pl-5 text-xs" data-help-topic-docs={g.key}>
              {g.sections.flatMap((s) => s.howTos).map((t) => (
                <li key={t.id}>
                  <Link to={howToRoute(t.id)} className="font-medium text-slate-700 underline hover:text-iadm-blue80" data-help-topic-doc={t.id}>
                    How To: {t.title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
