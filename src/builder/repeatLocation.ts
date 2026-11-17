/**
 * builder/repeatLocation.ts — THE LOCATION BLOCK (proposal flow, approved
 * 17 Nov 2026, design 6.1).
 *
 * A template's author selects a box and turns on "Repeat for each location".
 * That box is the template's location block: when a proposal is made from the
 * template it is copied once per location ticked, in the order ticked, each
 * copy bound to its location. The copying itself is the SERVER's
 * (oliver-api lib/proposalFill.js `fillDocument`), because a fill reads the
 * customer's locations, their saved maps and the business's prices; this
 * module is the mark on the box and what Document Studio says about it.
 *
 * The mark is `props.repeat = "location"` on the box: the same key the server
 * reads (`REPEAT_LOCATION`). A test pins the two spellings together.
 *
 * Pure: no React, no fetch.
 */
import type { BuilderDocument, Node } from "./model";
import { walkNodes } from "./model";
import { isContainer, patchNode } from "./treeOps";

/** The value of `props.repeat` on a location block. Mirrors oliver-api REPEAT_LOCATION. */
export const REPEAT_LOCATION = "location";

/** What the box says about itself in Document Studio. */
export const REPEAT_RIBBON = "Repeats for each location";

/** Is this node the box that repeats for each location? */
export function isLocationBlock(node: Node | null | undefined): boolean {
  return !!node && isContainer(node) && (node.props as any)?.repeat === REPEAT_LOCATION;
}

/** The id of the template's location block, or null when it has none. */
export function locationBlockId(doc: BuilderDocument): string | null {
  let found: string | null = null;
  walkNodes(doc, (hit) => { if (!found && isLocationBlock(hit.node)) found = hit.node.id; });
  return found;
}

/** Does this template already have a location block? A template has one. */
export function hasLocationBlock(doc: BuilderDocument): boolean {
  return locationBlockId(doc) !== null;
}

/**
 * Turn "Repeat for each location" on or off for one box.
 *
 * ONE BLOCK PER TEMPLATE: turning it on for a second box is refused (the same
 * document comes back by identity), because a fill copies one block and a
 * second mark would be a box that looks as though it repeats and does not.
 * Turning it on for anything that is not a box is refused the same way.
 */
export function setLocationBlock(doc: BuilderDocument, boxId: string, on: boolean): BuilderDocument {
  let target: Node | null = null;
  walkNodes(doc, (hit) => { if (hit.node.id === boxId) target = hit.node; });
  if (!target || !isContainer(target)) return doc;
  if (on) {
    const existing = locationBlockId(doc);
    if (existing === boxId) return doc;
    if (existing) return doc;
    return patchNode(doc, boxId, { repeat: REPEAT_LOCATION });
  }
  if (!isLocationBlock(target)) return doc;
  // `undefined` is dropped when the document is stored, so the box goes back
  // to the bytes of a box nobody ever marked.
  return patchNode(doc, boxId, { repeat: undefined });
}

/**
 * The business's proposal fields that have a value: token -> value.
 *
 * `fields` is what GET /proposal-flow/fields answers. A blank field is LEFT
 * OUT, so the page still treats its token as unfilled and What's wrong names
 * it; an empty string in the merge would print nothing where a blank line
 * belongs.
 */
export function businessFieldValues(fields: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of Array.isArray(fields) ? fields : []) {
    const key = String((f as any)?.field_key ?? "").trim();
    const value = String((f as any)?.value ?? "").trim();
    if (key && value) out[key] = value;
  }
  return out;
}

export default { REPEAT_LOCATION, REPEAT_RIBBON, isLocationBlock, locationBlockId, hasLocationBlock, setLocationBlock, businessFieldValues };
