/**
 * builder/starters/snowRemovalStandard.ts — the generic "Snow removal
 * (standard)" starter (proposal flow, approved 17 Nov 2026, design 10.2).
 *
 * ONE SOURCE FILE. `snow-removal-standard.json` here is byte-identical to
 * oliver-api `lib/starterTemplates/snow-removal-standard.json`: the server
 * fills the starter (lib/proposalFill.js), the Portal draws its card and opens
 * it in Document Studio, and both must be the same document. A test in each
 * repo pins the file's hash.
 *
 * PRIVACY: nothing of any business's terms, prices or data is in it. The words
 * are generic; the lines name a service ("Snow plowing") and take their price
 * from the business's own services and prices when a proposal is filled.
 */
import STARTER from "./snow-removal-standard.json";
import { deserialise, type BuilderDocument } from "../model";

export const SNOW_REMOVAL_STANDARD: { key: string; name: string; description: string } = {
  key: String((STARTER as any).key),
  name: String((STARTER as any).name),
  description: String((STARTER as any).description),
};

/** A fresh copy of the starter's document every time (a template is never shared by reference). */
export function snowRemovalStandardDocument(): BuilderDocument {
  return deserialise(JSON.parse(JSON.stringify((STARTER as any).document)));
}
