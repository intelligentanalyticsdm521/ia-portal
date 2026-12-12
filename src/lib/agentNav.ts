// agentNav — the ARGUS menu and its addresses (SCOPE_ARGUS_NAVIGATION_2026-10-31,
// approved 31 Oct 2026: "yes, build it").
//
// Brandon, 31 Oct 2026: "Lets do like AI Projects & Chat. Then put the chats in
// here, maybe add a projects navigation section where they can create new ones,
// remove/archive old ones. Then it should be Agents. That should have like
// ARION - Social, ARION - Blog, etc, right? Then it should follow the same flow
// as the rest of the navigation."
//
//   AI Projects and Chat  New chat | Chats | Projects  (ARGUS AI, argus_chat, ?view=)
//   Agents                Overview, then one row per role: "<PRODUCT> - <short name>",
//                         each the role's own page (?role=), its Needs you count beside it
//   Workflows             Workflows | Automations
//   Insights              Insights (Trends and Cross-Platform merged, as before)
//
// Every role row is shown (show, don't hide); a role that is off, not built or
// not in the plan says why on its page. A role row keeps its product's agent
// key (argus_agent_arion ...) as its feature key, so the plan wall and the
// product gate read exactly what they read before.
//
// PURE: no React, no MSAL, no import.meta, so test/argus-navigation.test.mjs
// imports it directly.
import { AGENTS_OVERVIEW_ROUTE, AGENT_NAME, AGENT_SERVICE_KEY, roleKeyOf, type AgentKey } from "./team";
import { idaTabFrom } from "./idaSettings";
import { MANAGER_NAMES } from "./managerNames";

/** One role row of the Agents menu. */
export interface RoleNav {
  role: string;
  agent: AgentKey;
  /** The short name in the menu ("Social"). */
  short: string;
}

/** The roles, in the menu's order (the mockup's: ARION, SPARK, OLIVER, ARGUS). */
export const ROLE_NAV: ReadonlyArray<RoleNav> = Object.freeze([
  { role: "arion.social", agent: "arion", short: "Social" },
  { role: "arion.blog", agent: "arion", short: "Blog" },
  { role: "arion.reviews", agent: "arion", short: "Reviews" },
  { role: "arion.seo", agent: "arion", short: "SEO" },
  { role: "arion.paid_social", agent: "arion", short: "Social Marketing" },
  { role: "arion.sem", agent: "arion", short: "SE Marketing" },
  { role: "spark.bulk", agent: "spark", short: "Bulk Marketing" },
  { role: "spark.promotions", agent: "spark", short: "Promotions" },
  { role: "oliver.outreach", agent: "oliver", short: "Customer Outreach" },
  { role: "oliver.scheduling", agent: "oliver", short: "Scheduling" },
  { role: "oliver.assistant", agent: "oliver", short: "Virtual Assistant" },
  { role: "argus.research", agent: "argus", short: "Research" },
] as RoleNav[]);

/**
 * IDA as your manager (MOCKUP_IDA_MANAGER_BY_PLAN_2026-11-16 question 3, approved 16 Nov 2026): each manager's
 * page is opened from its card on Agents (first on its agent's card), never a menu row, so the menu, its rows
 * and their Tour stops are exactly as before. Its page keeps only its banner; its plan is on Insights.
 */
export const MANAGER_NAV: ReadonlyArray<RoleNav> = Object.freeze([
  { role: "arion.manager", agent: "arion", short: MANAGER_NAMES.arion.name },
  { role: "spark.manager", agent: "spark", short: MANAGER_NAMES.spark.name },
  { role: "oliver.manager", agent: "oliver", short: MANAGER_NAMES.oliver.name },
  { role: "stella.manager", agent: "stella", short: MANAGER_NAMES.stella.name },
] as RoleNav[]);

/** "ARION - Social". */
export function roleNavLabel(r: Pick<RoleNav, "agent" | "short">): string {
  return `${AGENT_NAME[r.agent]} - ${r.short}`;
}

/** The menu row of a role (any job key, new or old), or null. */
export function roleNavOf(jobKey: string | null | undefined): RoleNav | null {
  const k = roleKeyOf(jobKey);
  return ROLE_NAV.find((r) => r.role === k) || MANAGER_NAV.find((r) => r.role === k) || null;
}

/** The roles of one agent, in the menu's order. */
export function rolesOf(agent: AgentKey): RoleNav[] {
  return ROLE_NAV.filter((r) => r.agent === agent);
}

// ── a role's page: /app/services/argus_agent_<agent>?role=<role>&tab=<tab> ───

export type RoleTab = "needs-you" | "plan" | "history" | "playbook" | "learnings" | "settings";
export const ROLE_TABS: ReadonlyArray<{ key: RoleTab; label: string }> = Object.freeze([
  { key: "needs-you", label: "Needs you" },
  { key: "plan", label: "Plan" },
  { key: "history", label: "History" },
  { key: "playbook", label: "Playbook" },
  { key: "learnings", label: "Learnings" },
  { key: "settings", label: "Settings" },
] as Array<{ key: RoleTab; label: string }>);

/**
 * ?tab= -> the tab. The old agent page's tabs land where their parts went:
 * Today -> Needs you (What I did is History, What I changed is Learnings),
 * What I know -> Settings (What I read about your business).
 */
export function roleTabFrom(v: string | null | undefined): RoleTab {
  if (ROLE_TABS.some((t) => t.key === v)) return v as RoleTab;
  if (v === "know") return "settings";
  return "needs-you";
}

/** A role's page. The first tab (Needs you) is the address without ?tab=. */
export function roleRoute(roleKey: string, tab?: RoleTab | null): string {
  const nav = roleNavOf(roleKey);
  const agent: AgentKey = nav?.agent || "arion";
  const q = new URLSearchParams();
  q.set("role", nav?.role || roleKeyOf(roleKey));
  if (tab && tab !== "needs-you") q.set("tab", tab);
  return `/app/services/${AGENT_SERVICE_KEY[agent]}?${q.toString()}`;
}

/** The menu row's address for a role (no tab). */
export function roleNavRoute(r: Pick<RoleNav, "role">): string {
  return roleRoute(r.role, null);
}

/**
 * Where an old agent address lands (/app/services/argus_agent_arion with no
 * role, or ?tab=&job= from an alert, an email or a saved link): the role it
 * names (?job=), else the agent's first role, its tab kept in the new tabs.
 * STELLA has no role in the menu yet: its old address opens the Agents
 * Overview. Null when the address already names one of the agent's roles.
 */
export function agentPageRedirect(agent: AgentKey, search: string): string | null {
  const q = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const role = q.get("role");
  if (role && roleNavOf(role)?.agent === agent && roleNavOf(role)?.role === role) return null;
  const asked = q.get("job") || role;
  const named = roleNavOf(asked);
  // A role that moved agent (SPARK SE Marketing and Social Marketing became ARION's, 10 Nov 2026):
  // an old link on the old agent's page lands on the role at its new home.
  const moved = !!named && named.agent !== agent && String(asked || "").split(".")[0] === agent;
  const target = named && (named.agent === agent || moved) ? named : rolesOf(agent)[0];
  if (!target) return AGENTS_OVERVIEW_ROUTE;
  const tab = q.get("tab");
  return roleRoute(target.role, tab ? roleTabFrom(tab) : null);
}

// ── AI Projects and Chat: /app/services/argus_chat?view= ─────────────────────

// needs (Ask IDA v2, MOCKUP_IDA_CHAT_2026-11-16 question 3): everything waiting for your OK, in the middle.
// plan (the Strategic Business Plan, approved 17 Nov 2026, question 2 A): Ask IDA > Strategic Business Plan, pinned first
// on the left list; the IDA Business Manager's report with her chat beside it (pages/ida/StrategicBusinessPlanPage).
// documents (Codex r12): every document across the chats, searchable, each with Preview (components/ida/IdaDocuments.tsx).
export type ChatView = "new" | "chats" | "projects" | "needs" | "documents" | "plan";
export const CHAT_VIEWS: ReadonlyArray<{ key: ChatView; label: string }> = Object.freeze([
  { key: "new", label: "New chat" },
  { key: "chats", label: "Chats" },
  { key: "projects", label: "Projects" },
  { key: "needs", label: "Needs you" },
  { key: "documents", label: "Documents" },
  { key: "plan", label: "Strategic Business Plan" },
] as Array<{ key: ChatView; label: string }>);

export const ARGUS_CHAT_KEY = "argus_chat";
export const ARGUS_CHAT_ROUTE = `/app/services/${ARGUS_CHAT_KEY}`;

/** ?view= -> the view. No view (an old ARGUS AI link) is the chats, as the page was. */
export function chatViewFrom(v: string | null | undefined): ChatView {
  return CHAT_VIEWS.some((c) => c.key === v) ? (v as ChatView) : "chats";
}

export function chatViewRoute(view: ChatView): string {
  return `${ARGUS_CHAT_ROUTE}?view=${view}`;
}

/** The section title on the menu and the page. */
export const AI_PROJECTS_AND_CHAT = "AI Projects and Chat";

// ── the menu's active row, for rows whose address carries a query ────────────

/**
 * Is this row's address the one open? A row with a query (?role=, ?view=) is
 * open only when the address carries the same values; a row without one by
 * its path, as NavLink does.
 */
export function navRowActive(route: string, pathname: string, search: string): boolean {
  const [path, query] = route.split("?");
  if (path !== pathname) return false;
  if (!query) return true;
  const want = new URLSearchParams(query);
  const have = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  for (const [k, v] of want.entries()) {
    // An address with no ?view= is the chats view (chatViewFrom), so the Chats row is open there.
    // Settings > IDA (12 Nov 2026, the approved simple menu): one row per page (What IDA may do, Agents,
    // How IDA works for you, Usage and limits, What IDA did); no ?tab=, or one it does not have, is What
    // IDA may do (lib/idaSettings.ts idaTabFrom).
    const idaTab = k === "tab" && path.endsWith("/argus_settings");
    const raw = have.get(k);
    const got = idaTab ? idaTabFrom(raw) : raw ?? (k === "view" ? "chats" : null);
    if (got !== v) return false;
  }
  return true;
}

/**
 * A row with no query that shares its page with a row that has one (Settings → ARGUS:
 * ARGUS settings and What ARGUS may do, ?view=permissions) steps back while that row is
 * open, so only one row of the menu is lit (6 Nov 2026).
 */
export function plainRowShadowed(route: string, siblings: readonly string[], pathname: string, search: string): boolean {
  const [path, query] = route.split("?");
  const mine = [...new URLSearchParams(query || "").entries()];
  // 9 Dec 2026: the same for a row WITH a query that another row's query contains and goes beyond (Run payroll ?view=run,
  // Bring in your old payroll ?view=run&step=switch): the more specific row wins, so only one row of the menu is lit.
  return siblings.some((o) => {
    if (o === route || !o.includes("?") || o.split("?")[0] !== path) return false;
    const theirs = new URLSearchParams(o.split("?")[1]);
    if ([...theirs.entries()].length <= mine.length) return false;
    if (!mine.every(([k, v]) => theirs.get(k) === v)) return false;
    return navRowActive(o, pathname, search);
  });
}
