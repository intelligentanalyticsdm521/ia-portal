/**
 * design/postsQueryPicker.ts - the Posts block's Query picker, pure (approved mockup
 * knowledge-base walks/MOCKUP_POSTS_QUERY_PICKER_2026-11-17.html; Brandon, 17 Nov 2026: "mockup approved, go
 * with your recommendations"): "Show posts from" a landing page (or every landing page), Include and Leave out
 * chips filled from a pop-up of the website's categories and tags with their post counts, "A post shows when it
 * has" any (the default) or all of the included pieces, and the live line "This page will show about N posts".
 * A new category is never added to a page by itself: a page shows only what its Include names (or every post
 * when Include is empty). The drawing is design/ui/PostsQueryPicker.tsx; publish honors the same choice
 * (postsQuery.ts scopeOf / inScope, arion/sites/postPages.ts).
 */
import { inScope, type QueryChoice } from "./postsQuery";

/** What the website has, read with its posts (arion/sites/blogGuide.ts): its landing pages, categories and tags, and each live post's pieces. */
export interface QueryData {
  landings: { name: string; slug: string }[];
  terms: { kind: "category" | "tag"; name: string; slug: string }[];
  /** Published posts only: the landing page each is on (its address) and its pieces ("category:<slug>", "tag:<slug>"). */
  posts: { landing: string; terms: string[] }[];
}

export type PickerTab = "both" | "category" | "tag";

export interface PickerItem { id: string; kind: "category" | "tag"; name: string; posts: number }

/** The "Show posts from" choices: each landing page by name and address, then Every landing page (value ""). */
export function landingChoices(data: QueryData | null, current = ""): { value: string; label: string }[] {
  const list = (data?.landings ?? []).map((l) => ({ value: l.slug, label: `${l.name} (/${l.slug}/)` }));
  // A saved landing page the website no longer has still shows, so the choice is never silently changed.
  if (current && !list.some((l) => l.value === current)) list.push({ value: current, label: `/${current}/` });
  return [...list, { value: "", label: "Every landing page" }];
}

const inLanding = (data: QueryData | null, landing: string) => (data?.posts ?? []).filter((p) => !landing || p.landing === landing);

/** The pop-up's list: categories first, then tags, the most used first; counted on the chosen landing page. */
export function pickerItems(data: QueryData | null, landing: string, tab: PickerTab = "both", search = ""): PickerItem[] {
  const posts = inLanding(data, landing);
  const q = search.trim().toLowerCase();
  return (data?.terms ?? [])
    .filter((t) => (tab === "both" || t.kind === tab) && (!q || t.name.toLowerCase().includes(q)))
    .map((t) => {
      const id = `${t.kind}:${t.slug}`;
      return { id, kind: t.kind, name: t.name, posts: posts.filter((p) => p.terms.includes(id)).length };
    })
    .sort((a, b) => (a.kind === b.kind ? b.posts - a.posts || a.name.localeCompare(b.name) : a.kind === "category" ? -1 : 1));
}

/** A piece's name for its chip (the address in words when the website no longer has it). */
export function pieceName(data: QueryData | null, id: string): string {
  const [kind, slug] = id.split(":");
  const t = (data?.terms ?? []).find((x) => x.kind === kind && x.slug === slug);
  return t ? t.name : (slug || id).replace(/-/g, " ");
}

/** Add the ticked pieces to a list, once each, in the order ticked. */
export function addPieces(list: string[], ids: Iterable<string>): string[] {
  const out = [...list];
  for (const id of ids) if (!out.includes(id)) out.push(id);
  return out;
}

/** How many posts the choice holds now (the live line). */
export function countFor(data: QueryData | null, c: QueryChoice): number {
  const q = { include: c.include, exclude: c.exclude, match: c.match };
  return inLanding(data, c.landing).filter((p) => inScope(p.terms, q)).length;
}

/** "This page will show about 73 posts, newest first, 12 per page." */
export function countLine(n: number, options: Record<string, unknown>): string {
  const per = Math.max(1, Math.min(48, Number(options.posts_per_page) || 9));
  const by = String(options.orderby || "date");
  const asc = options.order === "ASC";
  const order = by === "title" ? (asc ? "by title, Z to A" : "by title, A to Z") : by === "rand" ? "mixed up" : by === "comment_count" ? (asc ? "fewest comments first" : "most comments first") : by === "modified" ? (asc ? "oldest change first" : "last changed first") : asc ? "oldest first" : "newest first";
  return `This page will show about ${n} post${n === 1 ? "" : "s"}, ${order}, ${per} per page.`;
}
