// /app/help - Help: the How To guides, to read.
//
// Brandon, 1 Nov 2026: "THE HELP SCREEN WAS APPROVED FOR A HOW TO READ THROUGH WITH
// THE STEPS AND THOSE SHOULD FOLLOW THE SAME STEPS THE TOUR DOES JUST WRITTEN OUT FOR
// EACH SECTION." So this page is the read-through only:
//   the left rail's groups (help/helpTree.ts, the same tree as the header's Help
//   dropdown and Search), each with its full walkthrough's How To, then each of its
//   sections' How To. Each How To (/app/help/docs/<group>[/<section>],
//   DocumentationPage.tsx) is generated from the walkthrough's own steps, numbered.
//
// Not here, on purpose: launching a Tour or Self Guided (the header's Help dropdown
// does that) and the switches (Settings > Tutorials, /app/settings/tutorials).
//
// Access: account-level. Every signed-in member of the business gets here;
// this is not gated on owning a product (reference_account_settings_not_product_gated).
import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { useHelpTree } from "../../help/useHelpTree";
import { useHelpIsOpen } from "../../help/useHelpBusiness";
import { HowToIndex } from "./HowToIndex";

export default function HelpPage() {
  const tree = useHelpTree();
  useHelpIsOpen();
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <div>
        <Link to="/app/overview" className="inline-flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700">
          <ChevronLeft className="h-3.5 w-3.5" />
          Home
        </Link>
      </div>
      <section className="rounded-lg border bg-white p-5">
        <div className="text-xs font-semibold uppercase tracking-wide text-iadm-darkBlue">How To</div>
        <h1 className="text-2xl font-semibold text-slate-900">Help</h1>
        <p className="mt-1 text-sm text-slate-600">
          Every walkthrough written out, step by step: the same steps the Tour shows, numbered, for when you
          would rather read it. Open a full walkthrough, one section, or a How To.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          To take a Tour or do it Self Guided, press Help (the ? at the top of every page; on a phone, Menu, then Help).
        </p>
      </section>
      <HowToIndex tree={tree} />
    </div>
  );
}
