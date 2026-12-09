// agentKnowledge — the Portal's side of "agents that know the business and
// learn" (scope SCOPE_AGENT_KNOWLEDGE_AND_LEARNING_2026-10-26 §3.3). PURE: no
// React, no MSAL, no import.meta, so test/agent-knowledge-portal.test.mjs
// drives it directly.
//
//   Set up ARION     the interview questions, the proposal ARION reads out of a
//                    document (or the answers), the confirm body, and the
//                    answer that says what was written and what was left.
//   Playbook /       a role's knowledge: the active playbook and learnings, the
//   Learnings        changes ARION proposes (with their reason and evidence) and
//                    the version history.
//   Plan next month  the month plan's rows, their dates in the business's own
//                    time zone, and the per-row progress while drafts are written.
//   Needs you        the planned draft's date, type, channels, website category
//                    and tags, and its featured image: read only when present.
//
// Every reader takes the { data: … } envelope or the bare answer (the platform
// team routes answer bare, arion-api wraps), and a missing field is null, never
// a guess.
import { AGENT_NAME, ROLES, agentOfJob, roleKeyOf } from "./team";

/**
 * The roles that plan a month and whose agent reads the written Playbook and
 * Learnings before it works (scope §3.3). Every role has the Playbook and
 * Learnings tabs (showsKnowledgePanel); these two also have the Plan.
 */
export const KNOWLEDGE_ROLES: readonly string[] = Object.freeze(["arion.blog", "arion.social"]);

export function hasKnowledge(jobKey: string | null | undefined): boolean {
  return KNOWLEDGE_ROLES.includes(roleKeyOf(jobKey));
}

/**
 * The roles whose agent reads the written Playbook and Learnings before every
 * piece of work (Brandon, 31 Oct 2026: "allow them to add the process
 * document, or answer a few questions"), each where its work is written:
 *   arion.blog, arion.social  arion-api lib/contentPlan/layers.js (and they plan the month)
 *   arion.reviews             arion-api lib/gbpReplyRunner.js -> lib/gbpAiReply.js buildPrompt
 *   spark.bulk                LUMEN src/lib/campaignAgent/runner.js -> drafting.js
 *   oliver.outreach           oliver-api lib/qtcAgent/runner.js -> drafting.js
 *   oliver.assistant          LUMEN src/services/responder/drafting.js draftReply
 *   argus.research            LUMEN src/services/argus/research.js answerPrompt
 * Not here: a role that does no work yet (ARION's SEO, Social Marketing and
 * SE Marketing; SPARK's Promotions: Not built yet) and OLIVER's
 * Scheduling, whose pick calls no model, so there is nothing to read it.
 */
export const PLAYBOOK_READERS: readonly string[] = Object.freeze([
  "arion.blog", "arion.social", "arion.reviews", "spark.bulk", "oliver.outreach", "oliver.assistant", "argus.research",
]);

/** Does this role's agent read its written Playbook before it works? PURE. */
export function readsPlaybook(jobKey: string | null | undefined): boolean {
  return PLAYBOOK_READERS.includes(roleKeyOf(jobKey));
}

/**
 * Whether a role's page shows its Playbook and Learnings panel: every role
 * with its job row (platform-api's knowledge routes read any role of any
 * agent, routes/me/team.js readRole), and every role that reads its Playbook
 * always (Research has no job row on its page: it is the chat)
 * (SCOPE_ARGUS_NAVIGATION_2026-10-31: every role page has Playbook and
 * Learnings; until 31 Oct 2026 only Blog Posts and Social Media had them). PURE.
 */
export function showsKnowledgePanel(roleKey: string | null | undefined, hasJob: boolean): boolean {
  return hasJob || readsPlaybook(roleKey);
}

/**
 * Whether the Playbook tab shows the written Playbook (with Edit, or Write
 * one when it is empty): the role has one, or its agent reads one before it
 * works (PLAYBOOK_READERS), so "it follows the new version from its next
 * piece of work" is true. Otherwise the job description's steps (RoleSteps)
 * are the role's Playbook, never an empty page beside them. PURE.
 */
export function showsWrittenPlaybook(roleKey: string | null | undefined, active: { body_md?: string | null } | null | undefined): boolean {
  return !!(active && (active.body_md || "").trim()) || readsPlaybook(roleKey);
}

/**
 * How the banner's setup reads what the owner gave: ARION's Blog and Social
 * through ARION's reader (arion-api /arion/agent-setup/read: it writes both
 * roles' Playbooks and schedules from one document); every other role keeps
 * the owner's own words as its Playbook (the document as given, or the
 * answers under their questions), no model reads it and nothing is spent.
 * The owner reads and can edit it before anything is saved. PURE.
 */
export function setupReader(roleKey: string | null | undefined): "arion" | "as_given" {
  return !roleKey || hasKnowledge(roleKey) ? "arion" : "as_given";
}

/** The answers as a Playbook: each question a heading, the owner's answer under it. PURE. */
export function interviewPlaybook(questions: SetupQuestion[], answers: Record<string, string>): string {
  return questions
    .filter((q) => (answers[q.key] || "").trim())
    .map((q) => `## ${q.text}\n\n${answers[q.key].trim()}`)
    .join("\n\n");
}

/** One role's Playbook, in the owner's own words, as the review step shows it (nothing read by a model). PURE. */
export function asGivenProposal(roleKey: string, playbookMd: string): SetupProposal {
  return { profile: {}, roles: { [roleKeyOf(roleKey)]: { playbook_md: playbookMd.trim(), settings: {} } }, understood: [], missing: [] };
}

/** The Learnings tab with nothing learned yet: ARION's Blog and Social say how they learn; any other role says so plainly. PURE. */
export function learningsEmptyWords(roleKey: string | null | undefined, agentName: string): string {
  return hasKnowledge(roleKey)
    ? `Nothing learned yet. Once a week ${agentName} looks at how your posts did, and says so here when a difference is clear (at least 4 posts in each group). Too little to go on changes nothing.`
    : "Nothing learned yet.";
}

/** The blog role: its rows carry the website's category and tags. */
export function roleIsBlog(roleKey: string): boolean {
  return roleKeyOf(roleKey) === "arion.blog";
}

/** The role's name on screen ("Blog Posts"), from the one role list. */
export function knowledgeRoleName(roleKey: string): string {
  const k = roleKeyOf(roleKey);
  return ROLES.find((r) => r.key === k)?.name || k;
}

/**
 * The agent whose role this is, by its product name ("ARION", "SPARK",
 * "OLIVER"...): the role's own agent, never a fixed one (31 Oct 2026: the
 * Learnings card said "ARION found something" on every role). PURE.
 */
export function knowledgeAgentName(roleKey: string | null | undefined): string {
  const agent = agentOfJob(roleKey);
  return agent ? AGENT_NAME[agent] : "Your agent";
}

/** The heading of a suggested change: "SPARK found something", "ARION suggests a change to this playbook". PURE. */
export function proposedHeading(kind: "playbook" | "learnings", agentName: string): string {
  return kind === "playbook" ? `${agentName} suggests a change to this playbook` : `${agentName} found something`;
}

const enc = encodeURIComponent;

/** platform-api (scope §3.1). */
export const KNOWLEDGE_PATHS = Object.freeze({
  knowledge: (role: string) => `/me/team/${enc(roleKeyOf(role))}/knowledge`,
  playbook: (role: string) => `/me/team/${enc(roleKeyOf(role))}/playbook`,
  decide: (role: string, documentId: string, which: "approve" | "reject") =>
    `/me/team/${enc(roleKeyOf(role))}/knowledge/${enc(documentId)}/${which}`,
  questions: (agent: string, role?: string | null) =>
    `/me/agents/${enc(agent)}/setup/questions${role ? `?role=${enc(roleKeyOf(role))}` : ""}`,
  confirm: (agent: string) => `/me/agents/${enc(agent)}/setup/confirm`,
});

/**
 * arion-api (scope §3.2). The scope names them /api/v1/arion/…; arion-api
 * mounts its tenant routes at /arion/… (index.js) and has no /api/v1 prefix,
 * so the client asks /arion/… first and the scope's spelling when that is
 * not found (lib/arionApi.ts arionPlanRequest).
 */
export const ARION_PLAN_PATHS = Object.freeze({
  setupRead: "/arion/agent-setup/read",
  propose: "/arion/content-plan/propose",
  list: (month: string, roleKey?: string) =>
    `/arion/content-plan?month=${enc(month)}${roleKey ? `&roleKey=${enc(roleKeyOf(roleKey))}` : ""}`,
  item: (id: string) => `/arion/content-plan/${enc(id)}`,
  write: "/arion/content-plan/write",
  /** ONE blog piece on the topic the owner named in the chat (ask-ida-owner-words-1208, Codex 8 Dec 2026). */
  piece: "/arion/content-plan/piece",
  /** The owner's answers to a co-authored or Take row's questions (D-IDA-CONTENT-PLAN-NOT-IN-CHAT, 20 Nov 2026). */
  answers: (id: string) => `/arion/content-plan/${enc(id)}/answers`,
  /** The month's Take topics: GET kept, POST offer (3 to 5), POST pick (2 or 3). */
  takeTopics: (month: string) => `/arion/content-plan/take-topics?month=${enc(month)}`,
  takeTopicsOffer: "/arion/content-plan/take-topics",
  takeTopicsPick: "/arion/content-plan/take-topics/pick",
  image: (outputId: string) => `/arion/content-plan/output/${enc(outputId)}/image`,
});
export const ARION_SCOPE_PREFIX = "/api/v1";

/** Setup read and month planning: the model reads for 30 to 90 seconds. */
export const SLOW_MODEL_MS = 180_000;
/** How often the plan's progress is read while drafts are written. */
export const PLAN_POLL_MS = 5_000;
/** Stop reading progress after this long; the page says where to look. */
export const PLAN_POLL_GIVE_UP_MS = 30 * 60_000;

// ── small readers ───────────────────────────────────────────────────────────

/** The { data: … } envelope, or the bare answer. */
export function unwrap(body: unknown): unknown {
  if (body && typeof body === "object" && !Array.isArray(body) && "data" in (body as Record<string, unknown>)) {
    const d = (body as { data?: unknown }).data;
    if (d !== undefined && d !== null) return d;
  }
  return body;
}

function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

/** A JSON column read as an object or list: already parsed, or a string to parse. */
export function jsonish(v: unknown): unknown {
  if (typeof v !== "string") return v ?? null;
  const s = v.trim();
  if (!s) return null;
  try { return JSON.parse(s); } catch { return v; }
}

function str(v: unknown): string | null {
  if (typeof v === "string") return v.trim() ? v : null;
  if (typeof v === "number" && Number.isFinite(v)) return String(v);
  return null;
}

function list(v: unknown): unknown[] {
  const p = jsonish(v);
  return Array.isArray(p) ? p : [];
}

function strList(v: unknown): string[] {
  const p = jsonish(v);
  if (typeof p === "string") return p.split(",").map((s) => s.trim()).filter(Boolean);
  return list(p).map((x) => (typeof x === "string" ? x : str(obj(x).name) || str(obj(x).label) || "")).map((s) => s.trim()).filter(Boolean);
}

/** One line from a string, or an object that carries its words. */
export function lineOf(item: unknown): string | null {
  if (typeof item === "string") return item.trim() || null;
  const o = obj(item);
  const words = str(o.words) || str(o.text) || str(o.question) || str(o.line) || str(o.message) || str(o.label);
  const field = str(o.field) || str(o.key);
  const why = str(o.reason) || str(o.why);
  const base = words || field;
  if (!base) return null;
  return why ? `${base} (${why})` : base;
}

function lines(v: unknown): string[] {
  return list(v).map(lineOf).filter((s): s is string => !!s);
}

// ── settings, in words ──────────────────────────────────────────────────────

export const DAY_KEYS = Object.freeze(["sun", "mon", "tue", "wed", "thu", "fri", "sat"]);
export const DAY_NAMES: Readonly<Record<string, string>> = Object.freeze({
  sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday",
});

/** "monday", "Mon", "mon" → "mon"; anything else → null. */
export function dayKeyOf(v: unknown): string | null {
  const s = String(v ?? "").trim().toLowerCase().slice(0, 3);
  return DAY_KEYS.includes(s) ? s : null;
}

/** A role's days, whether the reader sent one day, a list, or a comma list. */
export function daysOf(settings: Record<string, unknown>): string[] {
  const raw = settings.days ?? settings.run_days ?? settings.run_day;
  const items = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(",") : [];
  return [...new Set(items.map(dayKeyOf).filter((d): d is string => !!d))];
}

export const SETTING_LABELS: Readonly<Record<string, string>> = Object.freeze({
  mode: "How it runs",
  enabled: "On",
  posts_per_week: "Posts a week",
  run_day: "Post day",
  run_days: "Post days",
  days: "Post days",
  run_time: "Post time",
  seed_topics: "Topics to lean towards",
  post_time: "Usual posting time",
  tone_blog: "Tone on the blog",
  tone_facebook: "Tone on Facebook",
  tone_instagram: "Tone on Instagram",
  tone_google: "Tone on your Google profile",
  tone_linkedin: "Tone on LinkedIn",
});

/**
 * A role's own name for its day and time where it is not "Post day" / "Post
 * time" (platform-api lib/team/learning.js OWNER_TIMING), so a SPARK
 * suggestion reads "Send day", never "Post day".
 */
export const ROLE_SETTING_LABELS: Readonly<Record<string, Readonly<Record<string, string>>>> = Object.freeze({
  "spark.bulk": Object.freeze({ run_day: "Send day", run_time: "Send time" }),
  "arion.seo": Object.freeze({ run_day: "Check day", run_time: "Check time" }),
});

export function settingLabel(key: string, roleKey?: string | null): string {
  const own = roleKey ? ROLE_SETTING_LABELS[roleKeyOf(roleKey)]?.[key] : undefined;
  return own || SETTING_LABELS[key] || key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export function settingValueWords(key: string, v: unknown): string {
  if (key === "mode") return v === "automatic" ? "Automatic" : v === "review" ? "Ask me first" : String(v ?? "");
  if (key === "run_day" || key === "days" || key === "run_days") {
    const d = daysOf({ [key]: v });
    if (d.length) return d.map((k) => DAY_NAMES[k]).join(", ");
  }
  if (typeof v === "boolean") return v ? "Yes" : "No";
  if (Array.isArray(v)) return v.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(", ");
  if (v && typeof v === "object") return JSON.stringify(v);
  return String(v ?? "");
}

/** A settings object as plain lines ("Posts a week: 3"). */
export function settingsLines(settings: unknown, roleKey?: string | null): string[] {
  const s = obj(jsonish(settings));
  return Object.entries(s)
    .filter(([, v]) => v !== null && v !== undefined && v !== "")
    .map(([k, v]) => `${settingLabel(k, roleKey)}: ${settingValueWords(k, v)}`);
}

/** Evidence (sample size, period, groups) as plain lines; never the raw object. */
export function evidenceLines(evidence: unknown): string[] {
  const e = jsonish(evidence);
  if (e === null || e === undefined || e === "") return [];
  if (typeof e === "string") return [e];
  if (Array.isArray(e)) return e.map((x) => (typeof x === "string" ? x : lineOf(x) || evidenceLines(x).join("; "))).filter(Boolean);
  const o = obj(e);
  const out: string[] = [];
  const n = o.sample_size ?? o.sampleSize ?? o.posts ?? o.n;
  if (n !== undefined && n !== null) out.push(`Based on ${n} posts`);
  const period = str(o.period) || (str(o.from) && str(o.to) ? `${o.from} to ${o.to}` : null);
  if (period) out.push(`Period: ${period}`);
  for (const [k, v] of Object.entries(o)) {
    if (["sample_size", "sampleSize", "posts", "n", "period", "from", "to"].includes(k)) continue;
    if (v === null || v === undefined || v === "") continue;
    out.push(`${settingLabel(k)}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`);
  }
  return out;
}

// ── a role's knowledge (GET /me/team/:role/knowledge) ───────────────────────

export interface KnowledgeDoc {
  document_id: string;
  version: number | null;
  status: string;
  body_md: string;
  settings: Record<string, unknown> | null;
  source: string | null;
  reason: string | null;
  evidence: unknown;
  created_at: string | null;
  created_by: string | null;
}

/** One change a version made: the line as it was and as it is now ("" = none). */
export interface KnowledgeChange { was: string; now: string }

export interface KnowledgeHistoryRow {
  /** playbook | learnings, when the server says which. */
  kind: string | null;
  document_id: string | null;
  version: number | null;
  status: string;
  source: string | null;
  created_at: string | null;
  created_by: string | null;
  reason: string | null;
  /** What this version changed (a change asked for in the chat), [] when it does not say. */
  changes: KnowledgeChange[];
  /** Who approved it and when (a suggestion the owner said yes to). */
  decided_by: string | null;
  decided_at: string | null;
}

/** A history row's was/now pairs, read only when present. PURE. */
export function changesOf(v: unknown): KnowledgeChange[] {
  return list(v)
    .map((c) => {
      const o = obj(c);
      return { was: typeof o.was === "string" ? o.was.trim() : "", now: typeof o.now === "string" ? o.now.trim() : "" };
    })
    .filter((c) => c.was || c.now);
}

export interface RoleKnowledge {
  playbook: { active: KnowledgeDoc | null; proposed: KnowledgeDoc[] };
  learnings: { active: KnowledgeDoc | null; proposed: KnowledgeDoc[] };
  history: KnowledgeHistoryRow[];
}

function num(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

export function normalizeDoc(raw: unknown): KnowledgeDoc | null {
  const o = obj(raw);
  const body = typeof o.body_md === "string" ? o.body_md : typeof o.bodyMd === "string" ? o.bodyMd : null;
  if (body === null) return null;
  const settings = obj(jsonish(o.settings_json ?? o.settings));
  return {
    document_id: String(o.document_id ?? o.documentId ?? o.id ?? ""),
    version: num(o.version),
    status: String(o.status || ""),
    body_md: body,
    settings: Object.keys(settings).length ? settings : null,
    source: str(o.source),
    reason: str(o.reason),
    evidence: jsonish(o.evidence_json ?? o.evidence ?? null),
    created_at: str(o.created_at ?? o.createdAt),
    created_by: str(o.created_by ?? o.createdBy),
  };
}

function kindOf(raw: unknown): { active: KnowledgeDoc | null; proposed: KnowledgeDoc[] } {
  const o = obj(raw);
  return {
    active: normalizeDoc(o.active),
    proposed: list(o.proposed).map(normalizeDoc).filter((d): d is KnowledgeDoc => !!d && !!d.document_id),
  };
}

export function normalizeKnowledge(body: unknown): RoleKnowledge {
  const o = obj(unwrap(body));
  return {
    playbook: kindOf(o.playbook),
    learnings: kindOf(o.learnings),
    history: list(o.history).map((h) => {
      const r = obj(h);
      return {
        kind: str(r.kind),
        document_id: str(r.document_id ?? r.documentId),
        version: num(r.version),
        status: String(r.status || ""),
        source: str(r.source),
        created_at: str(r.created_at ?? r.createdAt),
        created_by: str(r.created_by ?? r.createdBy),
        reason: str(r.reason),
        changes: changesOf(r.changes),
        decided_by: str(r.decided_by ?? r.decidedBy),
        decided_at: str(r.decided_at ?? r.decidedAt),
      };
    }),
  };
}

export const DOC_STATUS_WORDS: Readonly<Record<string, string>> = Object.freeze({
  active: "In use",
  proposed: "Suggested",
  superseded: "Replaced",
  rejected: "Not taken",
});

export const DOC_SOURCE_WORDS: Readonly<Record<string, string>> = Object.freeze({
  document: "from your document",
  interview: "from your answers",
  owner: "edited by you",
  agent: "suggested by ARION",
});

/** The versions of one kind (rows that don't say their kind are the playbook's). */
export function historyOf(rows: KnowledgeHistoryRow[], kind: "playbook" | "learnings"): KnowledgeHistoryRow[] {
  return rows.filter((r) => (r.kind || "playbook") === kind);
}

/** "27 Oct 2026" for a history row's date, in the browser's own calendar; "" when it is not a date. PURE. */
export function historyDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

/** Where a version came from, the agent's own suggestion named by its agent ("suggested by SPARK"). PURE. */
export function docSourceWords(source: string | null | undefined, agentName = "ARION"): string {
  if (!source) return "";
  return source === "agent" ? `suggested by ${agentName}` : DOC_SOURCE_WORDS[source] || source;
}

/** "Version 3 · In use · edited by you" (the agent's own suggestion: "suggested by <agentName>") */
export function versionLine(row: Pick<KnowledgeHistoryRow, "version" | "status" | "source">, agentName = "ARION"): string {
  const parts = [
    row.version != null ? `Version ${row.version}` : "A version",
    DOC_STATUS_WORDS[row.status] || row.status,
    docSourceWords(row.source, agentName),
  ].filter(Boolean);
  return parts.join(" · ");
}

// ── Set up ARION ────────────────────────────────────────────────────────────

export interface SetupQuestion { key: string; text: string; hint: string | null }

export function normalizeQuestions(body: unknown): SetupQuestion[] {
  const u = unwrap(body);
  const raw = Array.isArray(u) ? u : list(obj(u).questions);
  return raw.map((q, i) => {
    if (typeof q === "string") return { key: `q${i + 1}`, text: q, hint: null };
    const o = obj(q);
    const text = str(o.question) || str(o.text) || str(o.label) || str(o.prompt) || "";
    return { key: str(o.key) || str(o.id) || `q${i + 1}`, text, hint: str(o.hint) || str(o.help) || str(o.example) };
  }).filter((q) => q.text);
}

/** The interview's answers as one text, so the reader and the kept source see the same words. */
export function interviewText(questions: SetupQuestion[], answers: Record<string, string>): string {
  return questions
    .filter((q) => (answers[q.key] || "").trim())
    .map((q) => `${q.text}\n${answers[q.key].trim()}`)
    .join("\n\n");
}

export function interviewAnswers(questions: SetupQuestion[], answers: Record<string, string>) {
  return questions
    .filter((q) => (answers[q.key] || "").trim())
    .map((q) => ({ key: q.key, question: q.text, answer: answers[q.key].trim() }));
}

/** Only .md and .txt are read (scope §3.3); the browser reads them as text. */
export function acceptsSourceFile(name: string): boolean {
  return /\.(md|markdown|txt)$/i.test(name || "");
}

export interface SetupRole { playbook_md: string; settings: Record<string, unknown> }
export interface SetupProposal {
  profile: Record<string, string>;
  roles: Record<string, SetupRole>;
  understood: string[];
  missing: string[];
}

export function normalizeProposal(body: unknown): SetupProposal {
  const o = obj(unwrap(body));
  const p = obj(o.proposal && typeof o.proposal === "object" ? o.proposal : o);
  const profile: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj(p.profile))) {
    const s = typeof v === "string" ? v : Array.isArray(v) ? v.join(", ") : v == null ? "" : String(v);
    if (s.trim()) profile[k] = s;
  }
  const roles: Record<string, SetupRole> = {};
  for (const [k, v] of Object.entries(obj(p.roles))) {
    const r = obj(v);
    roles[roleKeyOf(k)] = {
      playbook_md: typeof r.playbook_md === "string" ? r.playbook_md : typeof r.playbook === "string" ? r.playbook : "",
      settings: obj(jsonish(r.settings)),
    };
  }
  return { profile, roles, understood: lines(p.understood), missing: lines(p.missing) };
}

/** The roles in the order the page shows them (Blog Posts, then Social Media), then any others. */
export function proposalRoleKeys(p: SetupProposal): string[] {
  const keys = Object.keys(p.roles);
  return [...KNOWLEDGE_ROLES.filter((k) => keys.includes(k)), ...keys.filter((k) => !KNOWLEDGE_ROLES.includes(k))];
}

/**
 * POST /me/agents/:agentKey/setup/confirm. A business detail the owner
 * blanked is left out (blank means "don't fill it"); the server fills only the
 * details still blank on its side.
 */
export function confirmBody(input: {
  sourceText: string;
  filename: string | null;
  source: "document" | "interview";
  proposal: SetupProposal;
}) {
  const profile: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.proposal.profile)) if (v.trim()) profile[k] = v.trim();
  const roles: Record<string, SetupRole> = {};
  for (const [k, r] of Object.entries(input.proposal.roles)) roles[k] = { playbook_md: r.playbook_md, settings: r.settings };
  return { sourceText: input.sourceText, filename: input.filename, source: input.source, profile, roles };
}

export interface ConfirmAnswer { written: string[]; left: string[] }

function answerLines(v: unknown, label: (k: string) => string): string[] {
  const p = jsonish(v);
  if (Array.isArray(p)) {
    return p.map((x) => {
      if (typeof x === "string") return label(x);
      const o = obj(x);
      const field = str(o.field) || str(o.key);
      const words = str(o.words) || str(o.message) || str(o.text);
      const why = str(o.reason) || str(o.why);
      const head = words || (field ? label(field) : null);
      return head ? (why ? `${head} (${why})` : head) : null;
    }).filter((s): s is string => !!s);
  }
  if (p && typeof p === "object") {
    return Object.entries(p as Record<string, unknown>).flatMap(([k, val]) => {
      if (val === false || val === null || val === undefined) return [];
      if (val === true) return [label(k)];
      if (typeof val === "string") return [`${label(k)}: ${val}`];
      const inner = answerLines(val, label);
      return inner.length ? inner.map((s) => `${label(k)}: ${s}`) : [label(k)];
    });
  }
  return typeof p === "string" && p.trim() ? [p] : [];
}

/** What the confirm wrote and what it left, in lines, whatever names the server gave the two lists. */
export function normalizeConfirmAnswer(body: unknown, label: (k: string) => string = (k) => k): ConfirmAnswer {
  const o = obj(unwrap(body));
  const written = o.written ?? o.wrote ?? o.saved ?? o.filled;
  const left = o.left ?? o.skipped ?? o.not_written ?? o.kept ?? o.leftAlone;
  return { written: answerLines(written, label), left: answerLines(left, label) };
}

// ── the month plan ──────────────────────────────────────────────────────────

export interface PlanItem {
  item_id: string;
  role_key: string | null;
  plan_month: string | null;
  planned_at: string | null;
  content_type: string | null;
  label: string | null;
  topic: string;
  keyword: string | null;
  brief: string | null;
  channels: string[];
  website: { category: string | null; tags: string[]; author: string | null; slug: string | null };
  status: string;
  output_id: string | null;
  error: string | null;
  /** The playbook says this piece needs the owner's own words (co-authored, a Take): ARION asks questions first. */
  owner_input?: boolean;
  /** ARION's questions while the row waits for the owner ('questions'): each with the answer sent, or null. */
  questions?: Array<{ q: string; a: string | null }>;
  /** The first draft ARION wrote before asking (no owner's words in it). */
  first_draft?: string | null;
  /** The owner's notes on the first draft, kept with the answers (ask-ida-pass2-1208: marked used beside the rewrite). */
  notes?: string | null;
  /** The written draft's own status (pending = waiting for the owner's yes, approved, ...), and, when read withDrafts, its words. */
  draft_status?: string | null;
  draft_title?: string | null;
  draft_body?: string | null;
  /** Why a held draft is held (Ask IDA pass 6): the words the check quoted and its own instruction. */
  draft_held?: Array<{ words: string; where: string | null; fix: string | null }>;
  /** What the writer left out from the owner's notes and why ("Left out from your notes: ..."; Ask IDA pass 5). */
  draft_left_out?: string | null;
  /** Where it lives once it went out (the website post's address), for the newsletter's recap (20 Nov 2026). */
  published_url?: string | null;
  published_at?: string | null;
}

export function normalizePlanItem(raw: unknown): PlanItem | null {
  const o = obj(raw);
  const id = str(o.item_id) || str(o.itemId) || str(o.id);
  if (!id) return null;
  const w = obj(jsonish(o.website_json ?? o.website));
  const cats = strList(w.categories);
  return {
    item_id: id,
    role_key: str(o.role_key) || str(o.roleKey),
    plan_month: str(o.plan_month) || str(o.month),
    planned_at: str(o.planned_at) || str(o.plannedAt),
    content_type: str(o.content_type) || str(o.contentType),
    label: str(o.label),
    topic: str(o.topic) || "",
    keyword: str(o.keyword),
    brief: str(o.brief),
    channels: strList(o.channels_json ?? o.channels),
    website: {
      category: str(w.category) || cats[0] || null,
      tags: strList(w.tags),
      author: str(w.author),
      slug: str(w.slug),
    },
    status: String(o.status || "proposed"),
    output_id: str(o.output_id) || str(o.outputId),
    error: str(o.error),
    owner_input: o.owner_input === true || o.owner_input === 1,
    questions: list(o.questions)
      .map((x) => { const q = obj(x); return { q: str(q.q) || str(q.question) || "", a: str(q.a) || str(q.answer) }; })
      .filter((x) => x.q),
    first_draft: str(o.first_draft) || str(o.first_draft_md),
    notes: str(o.notes),
    draft_status: str(o.draft_status),
    draft_title: str(o.draft_title),
    draft_body: str(o.draft_body),
    ...(list(o.draft_held).length ? { draft_held: list(o.draft_held).slice(0, 3).map((x) => { const h = obj(x); return { words: (str(h.words) || "").slice(0, 160), where: str(h.where), fix: str(h.fix) ? (str(h.fix) as string).slice(0, 220) : null }; }).filter((h) => h.words) } : {}),
    draft_left_out: /^Left out from your notes:/i.test(str(o.draft_left_out) || "") ? (str(o.draft_left_out) || "").slice(0, 400) : null,
    published_url: /^https?:\/\//.test(str(o.published_url) || "") ? str(o.published_url) : null,
    published_at: str(o.published_at),
  };
}

/** The plan's rows from any of the shapes: a list, { items }, { rows }, under { data } or not. */
export function normalizePlanItems(body: unknown, roleKey?: string): PlanItem[] {
  const u = unwrap(body);
  const o = obj(u);
  const raw = Array.isArray(u) ? u : list(o.items ?? o.rows ?? o.plan);
  const role = roleKey ? roleKeyOf(roleKey) : null;
  return raw
    .map(normalizePlanItem)
    .filter((i): i is PlanItem => !!i && (!role || !i.role_key || roleKeyOf(i.role_key) === role))
    .sort((a, b) => (Date.parse(a.planned_at || "") || 0) - (Date.parse(b.planned_at || "") || 0));
}

/** The time zone the plan answered with, when it names one. */
export function planTimeZone(body: unknown): string | null {
  const o = obj(unwrap(body));
  return str(o.time_zone) || str(o.timeZone) || str(obj(o.meta).time_zone) || null;
}

/** Next month, as YYYY-MM, from the local calendar. */
export function nextMonth(now: Date = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * The month the Plan tab opens on: the one the link names (?month=YYYY-MM) when it is this month or later, else next month.
 * (9 Dec 2026, Codex r7 content-plan-pieces: Needs you said "ARION is planning December 2026" and its link opened January
 * 2027 with "Nothing is planned yet", because the tab always opened on next month.) PURE.
 */
export function planMonthFromSearch(search: string, now: Date = new Date()): string {
  const m = /(?:^|[?&])month=(\d{4}-(?:0[1-9]|1[0-2]))(?:&|$)/.exec(String(search || ""));
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  return m && m[1] >= thisMonth ? m[1] : nextMonth(now);
}

/** "November 2026" */
export function monthWords(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return month;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 15)).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function validZone(tz: string | null | undefined): string | undefined {
  if (!tz) return undefined;
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return tz; } catch { return undefined; }
}

/** "Tue, Nov 3, 10:00 AM", in the business's time zone. */
export function formatInZone(iso: string | null | undefined, tz: string | null | undefined): string {
  if (!iso) return "No date yet";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "No date yet";
  return d.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: validZone(tz) });
}

function zoneParts(ms: number, tz: string | undefined) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(ms));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
  return { y: get("year"), mo: get("month"), d: get("day"), h: get("hour") % 24, mi: get("minute"), s: get("second") };
}

/** An instant → the picker's "YYYY-MM-DDTHH:mm", as the clock reads in the business's time zone. */
export function isoToZoneInput(iso: string | null | undefined, tz: string | null | undefined): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "";
  const p = zoneParts(ms, validZone(tz));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.y}-${pad(p.mo)}-${pad(p.d)}T${pad(p.h)}:${pad(p.mi)}`;
}

/** The picker's wall time in the business's time zone → the UTC instant (ISO). */
export function zoneInputToIso(value: string | null | undefined, tz: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value || "");
  if (!m) return null;
  const zone = validZone(tz);
  const wall = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]));
  // The zone's offset at that moment, found twice so a change of clocks lands right.
  let guess = wall;
  for (let i = 0; i < 2; i++) {
    const p = zoneParts(guess, zone);
    const asWall = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
    guess = wall - (asWall - guess);
  }
  return new Date(guess).toISOString();
}

export const PLAN_STATUS_WORDS: Readonly<Record<string, string>> = Object.freeze({
  // Say what it is (Brandon, 20 Nov 2026: "is this just the topics? Why doesn't it say that"): a planned row is a topic, nothing written.
  proposed: "Topic only",
  approved: "Waiting its turn",
  drafting: "Writing it now",
  questions: "Waiting for your answers",
  drafted: "Written: waiting in Needs you",
  failed: "Couldn't write it",
  removed: "Removed",
});

/** The marker the month planner puts first in a row's brief: how the topic follows the owner's direction (arion-api planner.js DIRECTION_FIT_LEAD). */
export const DIRECTION_FIT_LEAD = "How it follows your direction:";
/** That line's words, or null when the row has none. PURE. */
export function directionFitOf(brief: string | null | undefined): string | null {
  const line = String(brief || "").split(/\r?\n/).find((l) => l.trim().startsWith(DIRECTION_FIT_LEAD));
  const words = line ? line.trim().slice(DIRECTION_FIT_LEAD.length).trim() : "";
  return words || null;
}

export function planStatusWords(status: string): string {
  return PLAN_STATUS_WORDS[status] || status;
}

const CHANNEL_NAMES: Readonly<Record<string, string>> = Object.freeze({
  facebook: "Facebook", instagram: "Instagram", linkedin: "LinkedIn", google: "Google profile", gbp: "Google profile",
  google_business: "Google profile", website: "Website", blog: "Website", wordpress: "Website", x: "X", twitter: "X", tiktok: "TikTok",
});

export function channelWords(c: string): string {
  const k = c.trim().toLowerCase();
  return CHANNEL_NAMES[k] || c;
}

export function isRemoved(item: Pick<PlanItem, "status">): boolean {
  return item.status === "removed";
}

/** Rows still in the plan (removed ones are gone from the list). */
export function keptItems(items: PlanItem[]): PlanItem[] {
  return items.filter((i) => !isRemoved(i));
}

/**
 * The rows "Write these drafts" sends: the planned ones, and the ones that
 * could not be written (once the reason is fixed, the owner tries them again;
 * the server takes a failed row back while it has no draft). A failed row had
 * no way back on screen (26 Oct 2026: all 13 of IA's failed on a missing
 * "What you sell", fixed in Your business, and nothing could re-run them).
 */
export function writableIds(items: PlanItem[]): string[] {
  return items.filter((i) => i.status === "proposed" || (i.status === "failed" && !i.output_id)).map((i) => i.item_id);
}

export interface PlanProgress { total: number; drafted: number; failed: number; working: number; done: boolean; words: string }

/** Progress over the rows being written: done when every one is drafted or failed. */
export function planProgress(items: PlanItem[], ids: string[]): PlanProgress {
  const mine = items.filter((i) => ids.includes(i.item_id) && !isRemoved(i));
  const drafted = mine.filter((i) => i.status === "drafted").length;
  const failed = mine.filter((i) => i.status === "failed").length;
  const total = mine.length;
  const working = total - drafted - failed;
  const done = total > 0 && working === 0;
  let words: string;
  if (!done) words = `Writing ${Math.min(drafted + failed + 1, total)} of ${total}. You can leave this open or come back later.`;
  else if (failed === 0) words = `All ${drafted} drafts are written. They're waiting for you in Needs you.`;
  else if (drafted === 0) words = `None of the drafts could be written. Each row says why.`;
  else words = `${drafted} drafts are waiting for you in Needs you. ${failed} couldn't be written; each says why.`;
  return { total, drafted, failed, working, done, words };
}

// ── Needs you: a planned draft ──────────────────────────────────────────────

export interface PlannedDraftView {
  plannedAt: string | null;
  timeZone: string | null;
  label: string | null;
  channels: string[];
  category: string | null;
  tags: string[];
  imageUrl: string | null;
  imageAlt: string | null;
}

/**
 * The plan's fields on a Needs you row (arion-api's activity payload), read
 * from the row, its detail, or a plan object under either. Null when the row
 * carries none, so an older draft looks as it did.
 */
export function plannedDraftOf(row: unknown): PlannedDraftView | null {
  const r = obj(row);
  // Only ARION plans the month: a SPARK or OLIVER row is never read as a planned draft.
  const from = str(r.source) || str(r.product);
  if (from && from !== "arion") return null;
  const d = obj(r.detail);
  const plan = obj(r.plan ?? d.plan ?? r.plan_item ?? d.plan_item);
  const pick = (...keys: string[]): unknown => {
    for (const src of [plan, d, r]) for (const k of keys) if (src[k] !== undefined && src[k] !== null && src[k] !== "") return src[k];
    return null;
  };
  const website = obj(jsonish(pick("website", "website_json")));
  const image = pick("featured_image", "featured_image_url", "featured_image_uri", "image_url");
  const imageObj = obj(image);
  const imageUrl = typeof image === "string" ? image : str(imageObj.url) || str(imageObj.uri) || str(imageObj.src);
  const view: PlannedDraftView = {
    plannedAt: str(pick("planned_at", "plannedAt")),
    timeZone: str(pick("time_zone", "timeZone")),
    // "label" alone is read only from the plan object; on the row it would be some other label.
    label: str(plan.label) || str(pick("plan_label", "type_label")),
    channels: strList(pick("channels", "channels_json")),
    category: str(website.category) || strList(website.categories)[0] || str(pick("category")),
    tags: strList(website.tags ?? pick("tags")),
    imageUrl: imageUrl && /^(https?:|data:image\/|\/)/i.test(imageUrl) ? imageUrl : null,
    imageAlt: str(imageObj.alt) || str(pick("featured_image_alt", "image_alt")),
  };
  const any = view.plannedAt || view.label || view.channels.length || view.category || view.tags.length || view.imageUrl;
  return any ? view : null;
}

// ── markdown, read safely ───────────────────────────────────────────────────

export type MdBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "para"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "quote"; text: string }
  | { type: "code"; text: string }
  | { type: "table"; rows: string[][] }
  | { type: "rule" };

/** The owner's markdown as blocks; rendered as React elements, never as HTML. */
export function markdownBlocks(md: string | null | undefined): MdBlock[] {
  const out: MdBlock[] = [];
  const src = String(md || "").replace(/\r\n?/g, "\n").split("\n");
  let para: string[] = [];
  let items: string[] | null = null;
  let ordered = false;
  const flushPara = () => { if (para.length) out.push({ type: "para", text: para.join(" ") }); para = []; };
  const flushList = () => { if (items) out.push({ type: "list", ordered, items }); items = null; };
  for (let i = 0; i < src.length; i++) {
    const line = src[i];
    const t = line.trim();
    if (t.startsWith("```")) {
      flushPara(); flushList();
      const code: string[] = [];
      for (i++; i < src.length && !src[i].trim().startsWith("```"); i++) code.push(src[i]);
      out.push({ type: "code", text: code.join("\n") });
      continue;
    }
    if (!t) { flushPara(); flushList(); continue; }
    const h = /^(#{1,6})\s+(.*)$/.exec(t);
    if (h) { flushPara(); flushList(); out.push({ type: "heading", level: h[1].length, text: h[2].replace(/\s+#+\s*$/, "") }); continue; }
    if (/^([-*_])(\s*\1){2,}$/.test(t)) { flushPara(); flushList(); out.push({ type: "rule" }); continue; }
    if (t.startsWith("|")) {
      flushPara(); flushList();
      const rows: string[][] = [];
      for (; i < src.length && src[i].trim().startsWith("|"); i++) {
        const cells = src[i].trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
      }
      i--;
      out.push({ type: "table", rows });
      continue;
    }
    if (t.startsWith(">")) { flushPara(); flushList(); out.push({ type: "quote", text: t.replace(/^>\s?/, "") }); continue; }
    const ul = /^[-*+]\s+(.*)$/.exec(t);
    const ol = /^\d+[.)]\s+(.*)$/.exec(t);
    if (ul || ol) {
      flushPara();
      const isOl = !!ol;
      if (items && ordered !== isOl) flushList();
      if (!items) { items = []; ordered = isOl; }
      items.push((ul || ol)![1]);
      continue;
    }
    if (items && /^\s{2,}/.test(line)) { items[items.length - 1] += ` ${t}`; continue; }
    flushList();
    para.push(t);
  }
  flushPara(); flushList();
  return out;
}

export type MdInline = { type: "text" | "strong" | "em" | "code"; text: string } | { type: "link"; text: string; href: string };

/** **bold**, *italic*, `code` and [links](https://…) inside a line; anything else is text. */
export function markdownInline(text: string): MdInline[] {
  const out: MdInline[] = [];
  const re = /(\*\*([^*]+)\*\*|__([^_]+)__|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*\s][^*]*)\*|_([^_\s][^_]*)_)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ type: "text", text: text.slice(last, m.index) });
    if (m[2] || m[3]) out.push({ type: "strong", text: m[2] || m[3] });
    else if (m[4]) out.push({ type: "code", text: m[4] });
    else if (m[5]) {
      // Only a web address becomes a link; anything else (javascript:, data:) stays words.
      if (/^https?:\/\//i.test(m[6])) out.push({ type: "link", text: m[5], href: m[6] });
      else out.push({ type: "text", text: m[5] });
    } else out.push({ type: "em", text: m[7] || m[8] });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ type: "text", text: text.slice(last) });
  return out;
}
