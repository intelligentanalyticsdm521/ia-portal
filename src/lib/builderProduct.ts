// lib/builderProduct.ts - which product's color a builder wears.
//
// Brandon, walk 11 Nov 2026 (step 1.6): "The website studio is all yellows
// which is OLIVER and the branding should be the ARION Blue, then the document
// Studio should be the OLIVER Yellows. anything SPARK opens like Email Studio
// or whatever sections it owns should be the SPARK orange or red". Every
// builder had OLIVER (BuilderShell) or SPARK (the old Creative Studio) typed in.
//
// The rule, one home for it:
//   1. a builder that belongs to one product says so (Website Studio is ARION
//      wherever it is opened from);
//   2. otherwise it wears the product of the page it was opened from (a
//      proposal opened from SPARK Deals is SPARK's, from OLIVER Quotes &
//      Proposals OLIVER's; Creative Studio's my_brand_* pages are ARION's);
//   3. otherwise the builder's own home product (email and landing SPARK,
//      proposals and the Document Studio OLIVER, Creative Studio ARION).
//
// productOfRoute follows components/AppShell.tsx deriveProduct (the rail's
// active product) for every address that names a product: /app/oliver/* is
// OLIVER, my_brand_* is ARION, lumen_* is SPARK, the nested and the flat
// /app/services forms. One difference on purpose: a product's own settings
// page (spark_account_profile) lights the Settings rail, but a builder opened
// there is still that product's. Addresses that name no product (Home,
// Consulting, Settings, Ask IDA) answer null and the fallback decides.
//
// The colors themselves are never typed here: a product key goes to
// config/productTheme productColor and components/IadmModal PRODUCT_ACCENT.
// Pure (no React), so test/builder-branding.test.mjs runs it directly.

/** The products a builder can belong to (components/IadmModal IadmModalProduct). */
export type BuilderProduct = "spark" | "oliver" | "arion" | "argus" | "stella" | "forge";

/** The address's product prefix, as deriveProduct's map has it (LUMEN is SPARK's). */
const PREFIX: Record<string, BuilderProduct> = {
  arion: "arion",
  oliver: "oliver",
  spark: "spark",
  lumen: "spark",
  stella: "stella",
  forge: "forge",
  argus: "argus",
};

/** The product this address belongs to, or null when it names none. */
export function productOfRoute(pathname: string | null | undefined): BuilderProduct | null {
  const path = String(pathname || "");
  if (/^\/app\/oliver(\/|$)/.test(path)) return "oliver";
  const key = path.match(/^\/app\/services\/([a-z0-9_]+)/)?.[1];
  if (!key) return null;
  // Creative Studio (was My Brand) lives inside ARION.
  if (key.startsWith("my_brand_")) return "arion";
  // Nested /app/services/<product>/<feature>, then flat /app/services/<product>_<screen>.
  const nested = path.match(/^\/app\/services\/([a-z]+)(?:\/|$)/);
  if (nested && PREFIX[nested[1]]) return PREFIX[nested[1]];
  const flat = path.match(/^\/app\/services\/([a-z]+)_/);
  return (flat && PREFIX[flat[1]]) || null;
}

/** The BuilderShell adapters (builder/registry.ts BuilderAdapter) and their home product. */
export const ADAPTER_HOME: Record<"proposal" | "website" | "email" | "landing" | "brand", BuilderProduct> = {
  website: "arion",
  email: "spark",
  landing: "spark",
  proposal: "oliver",
  brand: "arion",
};

/** The Design Builder's modes (design/schema.ts ModeId) and their home product. */
export const DESIGN_MODE_HOME: Record<"website" | "document" | "designhub" | "logo" | "social" | "email", BuilderProduct> = {
  website: "arion",
  document: "oliver",
  designhub: "arion",
  logo: "arion",
  social: "arion",
  email: "spark",
};

/** Builders that belong to one product wherever they are opened: Website Studio is ARION's. */
const FIXED: Partial<Record<string, BuilderProduct>> = { website: "arion" };

/**
 * The product a builder wears: the one it was handed, else the one it always
 * belongs to, else the page it was opened from, else its home product.
 */
export function builderProduct(opts: {
  /** The adapter or Design Builder mode (website, email, landing, proposal, brand, document, ...). */
  kind: keyof typeof ADAPTER_HOME | keyof typeof DESIGN_MODE_HOME;
  pathname?: string | null;
  explicit?: BuilderProduct | null;
}): BuilderProduct {
  if (opts.explicit) return opts.explicit;
  const fixed = FIXED[opts.kind];
  if (fixed) return fixed;
  const home = (ADAPTER_HOME as Record<string, BuilderProduct>)[opts.kind]
    ?? (DESIGN_MODE_HOME as Record<string, BuilderProduct>)[opts.kind]
    ?? "arion";
  return productOfRoute(opts.pathname) ?? home;
}
