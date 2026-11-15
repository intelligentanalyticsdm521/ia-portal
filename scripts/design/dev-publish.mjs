// scripts/design/dev-publish.mjs — the Design Builder's publish-to-folder DEV
// target (ARION redesign scope, work step 4 phase 1, item 7).
//
//   node --import ./scripts/test-ts-loader.mjs scripts/design/dev-publish.mjs [--port 5190] [--out <dir>] [--sample]
//
// Compiles a site with THE SAME engine the builder preview uses
// (src/design/compile.ts), writes the files to a local folder and serves that
// folder over http so the result opens in a browser. No Hostinger, no SFTP:
// that is phase 5.
//
//   POST /__publish  {site, kit, brandIcon?}  compile + write + serve; answers the files and weights
//   GET  /__sites                 what has been published here
//   GET  /__site/<id>             make <id> the site served at /
//   POST /__forms                 the forms' dev endpoint: spam checks, then logged to forms.jsonl
//   GET  /...                     the current site's files, with its .htaccess redirects and 404 page
//   GET  http://<id>.localhost:<port>/...   that site's files, whatever /__site/<id> last picked
//
// Local development only: it binds 127.0.0.1 and allows CORS from the Portal's
// dev ports (5173-5176).
import http from "node:http";
import { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync, statSync, appendFileSync, copyFileSync, rmSync, createReadStream } from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { compileSite } from "../../src/design/compile.ts";
import { setShopContext } from "../../src/design/shopContext.ts";
import { normalizeSite } from "../../src/design/schema.ts";
import { iaSampleSite, IA_SAMPLE_KIT } from "../../src/design/samples/iaHome.ts";
import { parseHtaccess, redirectFor, siteFromHost, byteRange } from "./devPublishRoutes.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : dflt;
};
const PORT = Number(flag("--port", process.env.DESIGN_PUBLISH_PORT || 5190));
const OUT = path.resolve(flag("--out", path.join(os.tmpdir(), "ia-design-publish")));
const ALLOWED = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):517[3-6]$/;
mkdirSync(OUT, { recursive: true });

let current = null;

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".avif": "image/avif", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".json": "application/json",
  ".ico": "image/x-icon", ".webmanifest": "application/manifest+json",
  ".mp4": "video/mp4", ".webm": "video/webm", ".vtt": "text/vtt; charset=utf-8", ".pdf": "application/pdf",
};

/** Write one compiled site; the folder is replaced so no stale file survives. */
export function publish(siteRaw, kit, brandIcon) {
  const site = normalizeSite(siteRaw);
  // brandIcon: the business's Brand kit icon, for a site with no Site icon of its own (src/design/siteIcon.ts).
  const out = compileSite(site, { kit, formAction: "/__forms", ...(brandIcon && typeof brandIcon === "object" ? { brandIcon } : {}) });
  const dir = path.join(OUT, site.id);
  if (!dir.startsWith(OUT + path.sep)) throw new Error("bad site id");
  rmSync(dir, { recursive: true, force: true });
  for (const [rel, body] of Object.entries(out.files)) {
    const file = path.join(dir, rel);
    mkdirSync(path.dirname(file), { recursive: true });
    // The Site icon's pictures come as { base64 } (as arion-api's publish takes them).
    writeFileSync(file, typeof body === "string" ? body : Buffer.from(body.base64, "base64"));
  }
  // The sample's pictures (a real site's come from its media library in phase 5).
  const media = path.join(HERE, "..", "..", "public", "design-sample");
  if (existsSync(media)) {
    mkdirSync(path.join(dir, "design-sample"), { recursive: true });
    for (const f of readdirSync(media)) copyFileSync(path.join(media, f), path.join(dir, "design-sample", f));
  }
  current = site.id;
  return {
    id: site.id,
    dir,
    url: `http://127.0.0.1:${PORT}/`,
    files: Object.keys(out.files),
    pages: out.pages.map((p) => ({ path: p.path, weight: p.weight, types: p.types, unknown: p.unknown })),
  };
}

function send(res, status, body, type = "application/json", extra = {}) {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", ...extra });
  res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function cors(req) {
  const o = req.headers.origin;
  // The Portal's dev fetch wrapper adds its own headers (x-dev-tenant …): allow what the preflight asks for.
  const asked = String(req.headers["access-control-request-headers"] || "Content-Type").replace(/[^\w\-, ]/g, "");
  return o && ALLOWED.test(o) ? { "Access-Control-Allow-Origin": o, "Access-Control-Allow-Headers": asked, "Access-Control-Allow-Methods": "GET,POST,OPTIONS", Vary: "Origin" } : {};
}

function readBody(req, limit = 5_000_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => { size += c.length; if (size > limit) { reject(new Error("too large")); req.destroy(); } else chunks.push(c); });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

/** Multipart or urlencoded → fields (dev only; files are ignored). */
function parseForm(body, type) {
  const fields = {};
  if (/multipart\/form-data/.test(type)) {
    const boundary = /boundary=([^;]+)/.exec(type)?.[1];
    if (!boundary) return fields;
    for (const part of body.split(`--${boundary}`)) {
      const m = /name="([^"]+)"\r\n\r\n([\s\S]*)\r\n$/.exec(part);
      if (m) fields[m[1]] = m[2];
    }
    return fields;
  }
  for (const [k, v] of new URLSearchParams(body)) fields[k] = v;
  return fields;
}

const server = http.createServer(async (req, res) => {
  const h = cors(req);
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (req.method === "OPTIONS") return send(res, 204, "", "text/plain", h);
    if (req.method === "POST" && url.pathname === "/__publish") {
      const body = JSON.parse(await readBody(req));
      // The Shop widgets sell from the shop the builder knows (SCOPE_ARION_REDESIGN step 6).
      if (body.shop && typeof body.shop === "object") setShopContext(body.shop);
      return send(res, 200, publish(body.site, body.kit || IA_SAMPLE_KIT, body.brandIcon), "application/json", h);
    }
    if (req.method === "GET" && url.pathname === "/__sites") {
      const sites = readdirSync(OUT).filter((d) => statSync(path.join(OUT, d)).isDirectory());
      return send(res, 200, { out: OUT, current, sites }, "application/json", h);
    }
    if (req.method === "GET" && url.pathname.startsWith("/__site/")) {
      const id = url.pathname.slice(8).replace(/[^a-z0-9-]/g, "");
      if (existsSync(path.join(OUT, id))) current = id;
      return send(res, 302, "", "text/plain", { Location: "/" });
    }
    if (req.method === "POST" && url.pathname === "/__forms") {
      const fields = parseForm(await readBody(req, 200_000), req.headers["content-type"] || "");
      const started = Number(fields._t || 0);
      const tooFast = !started || Date.now() - started < 3000;
      const trapped = !!fields._hp;
      const verdict = trapped ? "spam: trap field filled" : tooFast ? "held: sent faster than a person types (or without the page script)" : "accepted";
      const row = { at: new Date().toISOString(), site: current, verdict, fields: Object.fromEntries(Object.entries(fields).filter(([k]) => k !== "_hp")) };
      appendFileSync(path.join(OUT, "forms.jsonl"), JSON.stringify(row) + "\n");
      const wantsJson = /json/.test(req.headers.accept || "");
      if (wantsJson) return send(res, verdict === "spam: trap field filled" ? 400 : 200, { ok: verdict === "accepted", verdict }, "application/json", h);
      const back = (fields._page || "/") + "?sent=1";
      return send(res, 303, "", "text/plain", { Location: back });
    }
    if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, { error: "method" });
    // http://<id>.localhost:5190/ pins one site whatever /__site/<id> last picked (devPublishRoutes.mjs).
    const site = siteFromHost(req.headers.host, (id) => existsSync(path.join(OUT, id))) || current;
    if (!site) return send(res, 200, "<p>Nothing published yet. POST /__publish or start with --sample.</p>", "text/html; charset=utf-8");
    const root = path.join(OUT, site);
    // The site's own .htaccess, as its host reads it: redirects first, then its 404 page.
    const ht = existsSync(path.join(root, ".htaccess")) ? parseHtaccess(readFileSync(path.join(root, ".htaccess"), "utf8")) : { rules: [], notFound: null };
    const moved = redirectFor(url.pathname, ht.rules);
    if (moved) return send(res, moved.code, "", "text/plain", { Location: moved.to });
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith("/")) rel += "index.html";
    const file = path.normalize(path.join(root, rel));
    if (!file.startsWith(root + path.sep) && file !== root) return send(res, 403, "no");
    if (!existsSync(file) || !statSync(file).isFile() || path.basename(file).startsWith(".ht") || path.basename(file) === ".ia-manifest.json") {
      const alt = path.join(file, "index.html");
      if (existsSync(alt)) return send(res, 301, "", "text/plain", { Location: url.pathname + "/" });
      const page404 = ht.notFound ? path.normalize(path.join(root, ht.notFound)) : "";
      if (page404 && page404.startsWith(root + path.sep) && existsSync(page404)) return send(res, 404, readFileSync(page404), "text/html; charset=utf-8");
      return send(res, 404, "<h1>Not found</h1>", "text/html; charset=utf-8");
    }
    const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
    // A video asks for parts of the file (Range), as the site's host answers it (devPublishRoutes.mjs byteRange).
    const size = statSync(file).size;
    const part = byteRange(req.headers.range, size);
    if (part === "bad") return send(res, 416, "", "text/plain", { ...h, "Content-Range": `bytes */${size}` });
    if (part) {
      res.writeHead(206, { "Content-Type": type, "Cache-Control": "no-store", "Accept-Ranges": "bytes", "Content-Range": `bytes ${part.start}-${part.end}/${size}`, "Content-Length": part.end - part.start + 1, ...h });
      if (req.method === "HEAD") return res.end();
      return createReadStream(file, { start: part.start, end: part.end }).pipe(res);
    }
    return send(res, 200, readFileSync(file), type, { ...h, "Accept-Ranges": "bytes" });
  } catch (e) {
    return send(res, 500, { error: String(e?.message || e) }, "application/json", h);
  }
});

if (args.includes("--sample")) {
  const r = publish(iaSampleSite(), IA_SAMPLE_KIT);
  console.log(`sample published to ${r.dir}`);
}
server.listen(PORT, "127.0.0.1", () => {
  console.log(`Design Builder dev publish target on http://127.0.0.1:${PORT}/ (folder ${OUT})`);
});
