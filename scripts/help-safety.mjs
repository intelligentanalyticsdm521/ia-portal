// help-safety.mjs - what may never appear in the shipped help index
// (src/help/helpIndex.json). The generator refuses hand-kept words that hit
// one of these and drops auto-derived words that do; test/ask-argus-help-
// safety.test.mjs scans the whole generated file with these and the dev
// business names, and fails on any hit.
//
// The index is product facts in plain words. Never a business's name, a
// person, an email address, a dollar figure, an internal address, a secret's
// name or shape, an internal word ("tenant"), a defect, a decision, or a
// model or data vendor's name.

export const UNSAFE = Object.freeze([
  { why: "an internal word (tenant)", re: /tenant/i },
  { why: "an email address", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}/ },
  { why: "a dollar figure", re: /\$\s?\d/ },
  { why: "a web address", re: /https?:\/\/|www\.|\.azurewebsites\.net|\.azurestaticapps\.net|localhost|127\.0\.0\.1|intelligentanalyticsdm\.com|\.local\b/i },
  { why: "a key vault or secret name", re: /\bkv-[a-z0-9]|key ?vault|(api[_-]?key|client[_-]?secret|password|token)\s*[:=]|PLATFORM_INTERNAL_TOKEN|connection ?string/i },
  { why: "a secret-shaped string", re: /\b(?=[A-Za-z0-9+/]*\d)(?=[A-Za-z0-9+/]*[A-Z])[A-Za-z0-9+/]{32,}={0,2}\b/ },
  { why: "a person's name", words: true, re: /\b(brandon|lilly|alex rivera|avery)\b/i },
  { why: "an AI model or data vendor's name", re: /\b(claude|anthropic|chatgpt|openai|gpt-?\d|gemini|se ?ranking|hunter\.io|apollo\.io|shield security|rank math|azure|acs\b|twilio|plaid|lumen|platform-api|oliver-api|arion-api)\b/i },
  { why: "a defect or internal note", words: true, re: /\b(defect|landmine|TODO|FIXME|hotfix|deprecated|legacy|placeholder|founder|super ?admin|stub)\b/i },
  // A contact's lifecycle is a status, never a stage; a deal's pipeline has
  // stages ("time in stage", Pipelines > stages), so only lifecycle phrasing
  // is refused (the Sales add-on release, 1 Nov 2026).
  { why: "lifecycle wording (say lifecycle status, never stage)", words: true, re: /\b(lifecycle|customer|contact|lead)\s+stages?\b/i },
  { why: "British spelling", words: true, re: /\b(colours?|organis(e|ed|es|ing|ation)|practise|enquir\w*|favourite|cheque)\b/i },
]);

/**
 * The hits in one text: [{ why, match }]. `code`: the text is an address or a
 * page hook (a route, a selector, an id), so only the hard rules apply (no
 * wording rules: "[data-bulk-stage]" is a hook, not a sentence).
 */
export function unsafeHits(text, extraNames = [], { code = false } = {}) {
  const out = [];
  const t = String(text || "");
  for (const u of UNSAFE) {
    if (code && u.words) continue;
    const m = u.re.exec(t);
    if (m) out.push({ why: u.why, match: m[0] });
  }
  for (const n of extraNames) {
    if (!n || n.length < 4) continue;
    const re = new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    const m = re.exec(t);
    if (m) out.push({ why: "a business's name", match: m[0] });
  }
  return out;
}

/** Fields that hold an address, a hook or a key rather than words. */
export const CODE_FIELDS = /(^|\.)(id|route|routes|selector|tourStep|parent|related|key|product|availability|min_tier|addon|kind)(\[\d+\])?$/;

/** Every string inside a JSON value, with where it is. */
export function* stringsIn(value, where = "") {
  if (typeof value === "string") { yield [where, value]; return; }
  if (Array.isArray(value)) { for (let i = 0; i < value.length; i++) yield* stringsIn(value[i], `${where}[${i}]`); return; }
  if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) yield* stringsIn(v, where ? `${where}.${k}` : k);
}
