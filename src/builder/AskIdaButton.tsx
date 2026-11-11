/**
 * builder/AskIdaButton.tsx - the ONE Ask IDA button every builder draws.
 *
 * Brandon, walk 11 Nov 2026 (step 1.6): "In the actual website studio I see ask
 * IDA, needs our branding." Each builder drew its own: a Sparkles icon in sky
 * blue (Website), in OLIVER gold (proposals, the old Creative Studio, the
 * Design Builder) and grey (Structure). IDA is its own brand on every address,
 * the same as the main chat (components/ida/IdaParts.tsx): the HD IDA node on
 * IDA Midnight, with an Ultraviolet edge. Never a product color, never IA orange,
 * never a Sparkles icon. A builder's PRODUCT color is its chrome
 * (lib/builderProduct.ts); IDA is not a product.
 *
 *   bar    square, on a builder's dark bar (the icon-only bar button)
 *   label  the node and "Ask IDA", on a dark bar (Design Builder, proposal header)
 *   quiet  the node alone on a light panel (Structure's title bar)
 *
 * IDA_ACTION is the panel's own verb ("Ask IDA", "Make a picture"): Ultraviolet.
 */
import type React from "react";
import { IDA_ACCENT, IDA_DARK, IdaOrb } from "../components/ida/IdaParts";

/** The Ask IDA panel's own verb button: IDA Ultraviolet, white words. */
export const IDA_ACTION: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, background: IDA_ACCENT, border: `1px solid ${IDA_ACCENT}`,
  color: "#fff", borderRadius: 6, padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer",
};

export function AskIdaButton({ variant = "bar", onClick, title = "Ask IDA", label = "Ask IDA", ...rest }: {
  variant?: "bar" | "label" | "quiet";
  onClick: (e: React.MouseEvent<HTMLButtonElement>) => void;
  title?: string;
  label?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "title" | "style" | "type">) {
  const base: React.CSSProperties = { display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
  const style: React.CSSProperties = variant === "quiet"
    ? { ...base, border: "none", background: "transparent", padding: 2 }
    : variant === "label"
      ? { ...base, gap: 6, background: IDA_DARK, border: `1px solid ${IDA_ACCENT}`, color: "#fff", borderRadius: 6, padding: "4px 11px 4px 6px", fontSize: 12, fontWeight: 700 }
      : { ...base, width: 28, height: 28, background: IDA_DARK, border: `1px solid ${IDA_ACCENT}`, borderRadius: 4, padding: 0 };
  return (
    <button type="button" data-ask-ida-button={variant} title={title} aria-label={variant === "label" ? undefined : title}
      onClick={onClick} style={style} {...rest}>
      <IdaOrb size={variant === "quiet" ? 15 : 20} />
      {variant === "label" && <span>{label}</span>}
    </button>
  );
}
