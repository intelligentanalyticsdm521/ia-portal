// ProductWorkflowsLink — the "Workflows for your website / office" card on a
// product's Dashboard (23 Oct 2026; the words and rules are productWorkflowsLinks).
import { Link } from "react-router-dom";
import { ArrowRight, Zap } from "lucide-react";
import { useOliverRole } from "../../hooks/useOliverRole";
import { PRODUCT_WORKFLOWS_LINKS, productWorkflowsLinkFor, type ProductWorkflowsLinkProduct } from "./productWorkflowsLinks";

export function ProductWorkflowsLink({ product, accent, className }: { product: ProductWorkflowsLinkProduct; accent: string; className?: string }) {
  const { roleInfo } = useOliverRole();
  if (!productWorkflowsLinkFor(product, roleInfo.allowedServiceKeys)) return null;
  const link = PRODUCT_WORKFLOWS_LINKS[product];
  return (
    <Link
      to={link.route}
      data-product-workflows-link={product}
      data-tour={link.tour}
      className={`flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 no-underline hover:border-slate-300 ${className ?? ""}`}
    >
      <span className="flex items-start gap-3">
        <Zap size={16} color={accent} className="mt-0.5 shrink-0" />
        <span>
          <span className="block text-sm font-semibold text-slate-900">{link.label}</span>
          <span className="mt-1 block text-xs leading-snug text-slate-500">{link.detail}</span>
        </span>
      </span>
      <ArrowRight size={14} color={accent} className="shrink-0" />
    </Link>
  );
}

export default ProductWorkflowsLink;
