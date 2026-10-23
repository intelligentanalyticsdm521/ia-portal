/**
 * QuickAddSheet — the phone tab bar's "+" (Brandon's decision, 23 Oct 2026).
 * The product you are in comes first. "Snap a receipt" is a camera input, so
 * the tap that opens the camera is the user's own (see quickActions.ts).
 */
import { useNavigate } from "react-router-dom";
import { Camera, ChevronRight } from "lucide-react";
import { Sheet } from "./Sheet";
import { QUICK_PRODUCT_LABEL, quickActionsFor, type QuickAction, type QuickProduct } from "./quickActions";
import { setPendingCapture } from "../../lib/pendingCapture";
import { useAppState } from "../../app/AppState";

export function QuickAddSheet({ open, onClose, currentProduct }: { open: boolean; onClose: () => void; currentProduct: string }) {
  const navigate = useNavigate();
  const { ownedProducts } = useAppState();
  // No sign-in list (dev, preview): offer everything; the page says if it is locked.
  const allowed = (p: QuickProduct) => ownedProducts.size === 0 || ownedProducts.has(p);
  const actions = quickActionsFor(currentProduct, allowed);

  const groups: Array<{ product: QuickProduct; items: QuickAction[] }> = [];
  for (const a of actions) {
    const g = groups.find((x) => x.product === a.product);
    if (g) g.items.push(a); else groups.push({ product: a.product, items: [a] });
  }

  function go(a: QuickAction) {
    onClose();
    navigate(a.route);
  }

  const row = "flex min-h-[52px] w-full items-center gap-3 px-5 text-left hover:bg-slate-50 active:bg-slate-100";

  return (
    <Sheet open={open} onClose={onClose} title="Quick add" labelledBy="quick-add-title">
      {groups.length === 0 && <p className="px-5 py-6 text-sm text-slate-500">Nothing to add from here yet.</p>}
      {groups.map((g) => (
        <section key={g.product} className="py-1">
          <h3 className="px-5 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{QUICK_PRODUCT_LABEL[g.product]}</h3>
          <ul>
            {g.items.map((a) => (
              <li key={a.key}>
                {a.capture === "receipt" ? (
                  // A <label> around the input: the tap IS the camera opening.
                  <label className={row + " cursor-pointer"} data-quick-action={a.key}>
                    <Camera aria-hidden className="h-5 w-5 shrink-0 text-indigo-600" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-slate-900">{a.label}</span>
                      <span className="block text-xs text-slate-500">{a.hint}</span>
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = "";
                        if (f) setPendingCapture("receipt", f);
                        go(a);
                      }}
                    />
                  </label>
                ) : (
                  <button type="button" className={row} onClick={() => go(a)} data-quick-action={a.key}>
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white" aria-hidden>+</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-medium text-slate-900">{a.label}</span>
                      <span className="block text-xs text-slate-500">{a.hint}</span>
                    </span>
                    <ChevronRight aria-hidden className="h-4 w-4 text-slate-400" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}
