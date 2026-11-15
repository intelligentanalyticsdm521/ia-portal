// test/auth-redirect-origins.test.mjs — the sign-in return address follows the
// web address (brand by host, 10 Nov 2026), but only for allowlisted origins.
// One build serves portal.intelligentanalyticsdm.com and portal.getida.ai; an
// IDA user must come back to portal.getida.ai after signing in, and IA's
// address must behave exactly as it does today.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { allowedRedirectOrigins, normalizeOrigin, resolveAuthRedirects } from "../src/auth/redirectOrigins.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");

const PROD = {
  configuredRedirectUri: "https://portal.intelligentanalyticsdm.com/auth/callback",
  configuredPostLogoutRedirectUri: "https://portal.intelligentanalyticsdm.com/",
  allowedOriginsCsv: "https://portal.intelligentanalyticsdm.com,https://portal.getida.ai",
};

test("IA's address: exactly today's configured addresses", () => {
  const r = resolveAuthRedirects({ ...PROD, origin: "https://portal.intelligentanalyticsdm.com" });
  assert.equal(r.redirectUri, PROD.configuredRedirectUri);
  assert.equal(r.postLogoutRedirectUri, PROD.configuredPostLogoutRedirectUri);
});

test("IDA's address: sign-in comes back to portal.getida.ai", () => {
  const r = resolveAuthRedirects({ ...PROD, origin: "https://portal.getida.ai" });
  assert.deepEqual(r, {
    redirectUri: "https://portal.getida.ai/auth/callback",
    postLogoutRedirectUri: "https://portal.getida.ai/",
    followsOrigin: true,
  });
});

test("an origin not on the allowlist gets the configured addresses, never its own", () => {
  for (const origin of ["https://evil.example", "https://portal.getida.ai.evil.example", "http://portal.getida.ai", "", "null"]) {
    const r = resolveAuthRedirects({ ...PROD, origin });
    assert.equal(r.redirectUri, PROD.configuredRedirectUri, origin);
    assert.equal(r.postLogoutRedirectUri, PROD.configuredPostLogoutRedirectUri, origin);
    assert.equal(r.followsOrigin, false, origin);
  }
});

test("no allowlist set: today's behavior everywhere (the configured origin still allowed)", () => {
  const cfg = { ...PROD, allowedOriginsCsv: undefined };
  assert.equal(resolveAuthRedirects({ ...cfg, origin: "https://portal.getida.ai" }).redirectUri, PROD.configuredRedirectUri);
  assert.equal(resolveAuthRedirects({ ...cfg, origin: "https://portal.intelligentanalyticsdm.com" }).redirectUri, PROD.configuredRedirectUri);
});

test("localhost keeps working with the dev settings and no new setting", () => {
  const dev = {
    configuredRedirectUri: "http://localhost:5173/auth/callback",
    configuredPostLogoutRedirectUri: "http://localhost:5173/",
  };
  const r = resolveAuthRedirects({ ...dev, origin: "http://localhost:5173" });
  assert.equal(r.redirectUri, "http://localhost:5173/auth/callback");
  assert.equal(r.postLogoutRedirectUri, "http://localhost:5173/");
  // ida.localhost follows only once it is allowlisted.
  assert.equal(resolveAuthRedirects({ ...dev, origin: "http://ida.localhost:5173" }).redirectUri, dev.configuredRedirectUri);
  assert.equal(
    resolveAuthRedirects({ ...dev, origin: "http://ida.localhost:5173", allowedOriginsCsv: "http://ida.localhost:5173" }).redirectUri,
    "http://ida.localhost:5173/auth/callback",
  );
});

test("a relative post-sign-out setting lands on the page's own origin", () => {
  const r = resolveAuthRedirects({ ...PROD, configuredPostLogoutRedirectUri: "/", origin: "https://portal.getida.ai" });
  assert.equal(r.postLogoutRedirectUri, "https://portal.getida.ai/");
  const off = resolveAuthRedirects({ ...PROD, configuredPostLogoutRedirectUri: undefined, origin: "https://evil.example" });
  assert.equal(off.postLogoutRedirectUri, "/");
});

test("the allowlist is normalized: case, trailing slash, paths; junk dropped", () => {
  assert.deepEqual(
    allowedRedirectOrigins(" HTTPS://Portal.GetIDA.ai/ , https://portal.getida.ai/auth/callback, javascript:alert(1), nonsense, ,", "https://portal.intelligentanalyticsdm.com/auth/callback"),
    ["https://portal.getida.ai", "https://portal.intelligentanalyticsdm.com"],
  );
  assert.equal(normalizeOrigin("ftp://x.test"), "");
  assert.equal(normalizeOrigin("https://x.test:8443/a"), "https://x.test:8443");
});

test("pca.ts hands MSAL the resolved addresses, and the production build lists both Portal origins", () => {
  const pca = read("src/auth/pca.ts");
  assert.match(pca, /resolveAuthRedirects\(\{/);
  assert.match(pca, /redirectUri: resolved\.redirectUri,/);
  assert.match(pca, /const postLogoutRedirectUri = resolved\.postLogoutRedirectUri;/);
  assert.match(pca, /allowedOriginsCsv: import\.meta\.env\.VITE_AUTH_REDIRECT_ORIGINS/);
  const env = read(".env.production");
  const line = env.split("\n").find((l) => l.startsWith("VITE_AUTH_REDIRECT_ORIGINS="));
  assert.ok(line, "VITE_AUTH_REDIRECT_ORIGINS is set for production");
  assert.deepEqual(allowedRedirectOrigins(line.split("=")[1]), ["https://portal.intelligentanalyticsdm.com", "https://app.getida.ai"], "IDA's address is app.getida.ai (13 Nov 2026)");
  assert.ok(env.includes("VITE_AUTH_REDIRECT_URI=https://portal.intelligentanalyticsdm.com/auth/callback"), "the configured address is unchanged");
});
