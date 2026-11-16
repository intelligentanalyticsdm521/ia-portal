#!/usr/bin/env node
// ida-basic-check-prod.mjs - the IDA Basic checker, against PRODUCTION, read-only
// (D-ASKIDA-BASIC-MISSES-HOWTO-AND-TROUBLESHOOTING, Brandon 16 Nov 2026: the checker he asked for after
// each reset; memory feedback_ask_ida_must_answer_the_question).
//
// What it does, in order, and nothing else:
//   1. reads the Portal that is live (https://app.getida.ai/version.json) and says whether this checkout
//      is the same commit, so the grade is the grade of what customers use
//   2. grades the question bank (test/fixtures/ida-basic-questions.json) through the same answer path
//      the bubble and the doer chat use (scripts/ida-basic-eval.mjs): pass rate, held-out pass rate,
//      "Do you mean" rate, every miss
//   3. SELECT only on production: the business's social connections (default Intelligent Analytics) (iadm_platform
//      core.tenant_social_connection: platform, status, display name), so Brandon's two examples are
//      answered with the live state IA sees; and the newest rows of IDA Basic's learning log
//      (iadm_services lumen.ida_basic_log), the questions customers asked that it could not place
//   4. prints Brandon's two examples as IDA Basic answers them today
//
// READ ONLY: every statement passes selectOnly() (SELECT or WITH, nothing that writes), the connection
// asks for ApplicationIntent=ReadOnly, and nothing here posts, puts or deletes anywhere.
// Sign-in: Brandon's own Entra token from `az account get-access-token` (reference_prod_db_access).
// mssql is borrowed from a LUMEN checkout (LUMEN_DIR, default ../rv-lumen); the Portal has no SQL client.
//
// Run:  node --import ./scripts/test-ts-loader.mjs scripts/ida-basic-check-prod.mjs [--no-db] [--json]
import path from "node:path";
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { evaluate, INDEX } from "./ida-basic-eval.mjs";
import { basicRoute, withLiveState } from "../src/lib/idaBasic/route.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SERVER = process.env.PROD_SQL_SERVER || "sql-iadm-prod-cus.database.windows.net";
const PORTAL = process.env.PROD_PORTAL || "https://app.getida.ai";

/** Only a read may reach production. */
export function selectOnly(statement) {
  const s = String(statement || "").replace(/--.*$/gm, "").trim();
  if (!/^(select|with)\b/i.test(s) || /\b(insert|update|delete|merge|drop|alter|create|truncate|exec|execute|grant|revoke|into)\b/i.test(s) || s.includes(";")) {
    throw new Error(`refused (read-only checker): ${s.slice(0, 80)}`);
  }
  return s;
}

async function pool(database) {
  const lumenDir = process.env.LUMEN_DIR || path.resolve(ROOT, "..", "rv-lumen");
  const sql = createRequire(path.join(lumenDir, "package.json"))("mssql");
  const token = execSync("az account get-access-token --resource https://database.windows.net --query accessToken -o tsv", { encoding: "utf8" }).trim();
  const p = await new sql.ConnectionPool({
    server: SERVER, database,
    options: { encrypt: true, trustServerCertificate: false, readOnlyIntent: true },
    authentication: { type: "azure-active-directory-access-token", options: { token } },
    connectionTimeout: 30000, requestTimeout: 60000,
  }).connect();
  return { sql, p, read: async (statement, params = {}) => {
    const req = p.request();
    for (const [k, v] of Object.entries(params)) req.input(k, v);
    return (await req.query(selectOnly(statement))).recordset;
  } };
}

async function liveVersion() {
  try {
    const r = await fetch(`${PORTAL}/version.json`, { headers: { "cache-control": "no-cache" } });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const out = { at: new Date().toISOString() };
  const v = await liveVersion();
  const head = execSync("git rev-parse HEAD", { cwd: ROOT, encoding: "utf8" }).trim();
  const live = String(v?.commit || v?.sha || v?.version || "");
  out.portal = { live: live || null, checkout: head, same: !!live && (head.startsWith(live) || live.startsWith(head.slice(0, 7))) };

  const r = evaluate({ index: INDEX, features: null, flowNames: [], business: "Intelligent Analytics" });
  out.bank = { total: r.total, top1: r.top1, heldOut: r.top1HeldOut, disambiguation: r.disambiguation, misses: r.misses };

  let conns = null;
  if (!process.argv.includes("--no-db")) {
    try {
      const plat = await pool("iadm_platform");
      // The business to answer for: --business <name start>, default Intelligent Analytics (Brandon's own business, where he asked).
      const want = (process.argv[process.argv.indexOf("--business") + 1] && process.argv.includes("--business")) ? process.argv[process.argv.indexOf("--business") + 1] : "Intelligent Analytics";
      const owner = (await plat.read("SELECT TOP 1 tenant_id FROM core.tenants WHERE name LIKE @n OR full_name LIKE @n ORDER BY created_at", { n: `${want}%` }))[0]?.tenant_id;
      conns = owner ? await plat.read("SELECT platform, status, display_name, account_username FROM core.tenant_social_connection WHERE tenant_id = @t", { t: owner }) : [];
      out.liveState = conns.map((c) => `${c.platform}: ${c.status}${c.display_name ? ` (${c.display_name})` : ""}`);
      await plat.p.close();
    } catch (e) { out.liveState = `could not read: ${e.message}`; }
    try {
      const svc = await pool("iadm_services");
      const has = (await svc.read("SELECT OBJECT_ID('lumen.ida_basic_log', 'U') AS id"))[0]?.id;
      out.learningLog = has ? await svc.read("SELECT TOP 25 created_at, event, question, intent, area, sections, confidence FROM lumen.ida_basic_log ORDER BY created_at DESC") : "lumen.ida_basic_log is not on production yet (migration 343)";
      await svc.p.close();
    } catch (e) { out.learningLog = `could not read: ${e.message}`; }
  }

  // Brandon's two examples, as he asked them, with the live state IA sees.
  const deps = { index: INDEX, features: null, flowNames: [], business: "Intelligent Analytics" };
  const turns = [{ from: "you", text: "how do I connect my linkedin page" }, { from: "ida", text: "", basic: { objects: ["linkedin"], action: "connect" } }];
  const a1 = basicRoute("how do I disconnect it", turns, deps);
  const a2 = basicRoute("I'm having problems getting my linked in posts to work", [], deps);
  const show = (a) => (a.kind === "answer" ? withLiveState(a.message, Array.isArray(conns) ? conns : null, { business: "Intelligent Analytics" }).text : `(${a.kind})`);
  out.examples = { "how do I disconnect it (after LinkedIn)": show(a1), "I'm having problems getting my linked in posts to work": show(a2) };

  if (process.argv.includes("--json")) { console.log(JSON.stringify(out, null, 2)); process.exit(0); }
  const pct = (x) => `${(100 * x).toFixed(1)}%`;
  console.log(`IDA Basic checker, ${out.at}`);
  console.log(`Portal live: ${out.portal.live || "unknown"}; this checkout: ${head.slice(0, 8)}${out.portal.same ? " (the same)" : " (NOT the live commit: the grade is for this checkout)"}`);
  console.log(`Question bank: ${r.total} questions, pass ${pct(r.top1)}, held-out ${pct(r.top1HeldOut)}, "Do you mean" ${pct(r.disambiguation)}`);
  for (const m of r.misses) console.log(`  MISS ${m.q}  (want ${m.expect}; got ${m.got}${m.options.length ? `: ${m.options.join(" | ")}` : ""})`);
  console.log(`Live state (IA): ${Array.isArray(out.liveState) ? out.liveState.join("; ") || "no connections" : out.liveState || "skipped"}`);
  console.log(`Learning log: ${Array.isArray(out.learningLog) ? `${out.learningLog.length} newest rows` : out.learningLog || "skipped"}`);
  if (Array.isArray(out.learningLog)) for (const row of out.learningLog) console.log(`  ${new Date(row.created_at).toISOString().slice(0, 16)} ${row.event} [${row.area || "-"}] ${row.question}`);
  for (const [q, a] of Object.entries(out.examples)) console.log(`\nQ: ${q}\nA: ${a}`);
}
