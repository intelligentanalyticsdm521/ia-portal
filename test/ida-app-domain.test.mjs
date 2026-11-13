// test/ida-app-domain.test.mjs - IDA's own address and sign-in: app.getida.ai
// (Brandon 13 Nov 2026: "go ahead and get an agent started on that so the sign
// in works properly ... app.getida.ai is also acceptable and probably more
// business friendly"; decided app.getida.ai). An IDA customer opens
// app.getida.ai, sees IDA (portal and sign-in), signs in, and lands back on
// app.getida.ai; portal.intelligentanalyticsdm.com keeps Intelligent
// Analytics exactly. Runbook: knowledge-base projects/RUNBOOK_IDA_APP_DOMAIN_2026-11-13.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { brandKeyForHost, brandForKey, IDA_BRAND, IA_BRAND, BRAND_HOSTS } from "../src/config/brand.ts";
import { resolveAuthRedirects } from "../src/auth/redirectOrigins.ts";
import { authSettingsFor } from "../src/auth/brandAuth.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");
const envLine = (env, name) => (env.split("\n").find((l) => l.startsWith(`${name}=`)) || "").slice(name.length + 1);

test("app.getida.ai is IDA's address: the brand, and every IDA link", () => {
  assert.equal(brandKeyForHost("app.getida.ai"), "ida");
  assert.equal(brandKeyForHost("APP.GetIDA.ai:443"), "ida");
  assert.equal(BRAND_HOSTS["app.getida.ai"], "ida");
  assert.equal(IDA_BRAND.portalUrl, "https://app.getida.ai");
  assert.equal(brandForKey("ida", {}, "VITE_").portalUrl, "https://app.getida.ai");
  // The white label is untouched.
  assert.equal(brandKeyForHost("portal.intelligentanalyticsdm.com"), "ia");
  assert.equal(IA_BRAND.portalUrl, "https://portal.intelligentanalyticsdm.com");
  // A held default: an unlisted address (the SWA's own name) stays IA until the switch.
  assert.equal(brandKeyForHost("green-mud-0d1055e10.1.azurestaticapps.net", { VITE_BRAND_DEFAULT: "ia" }, "VITE_"), "ia");
});

test("production build: sign-in from app.getida.ai comes back to app.getida.ai, and sign-out too", () => {
  const env = read(".env.production");
  const cfg = {
    configuredRedirectUri: envLine(env, "VITE_AUTH_REDIRECT_URI"),
    configuredPostLogoutRedirectUri: envLine(env, "VITE_AUTH_POST_LOGOUT_REDIRECT_URI"),
    allowedOriginsCsv: envLine(env, "VITE_AUTH_REDIRECT_ORIGINS"),
  };
  assert.deepEqual(resolveAuthRedirects({ ...cfg, origin: "https://app.getida.ai" }), {
    redirectUri: "https://app.getida.ai/auth/callback",
    postLogoutRedirectUri: "https://app.getida.ai/",
    followsOrigin: true,
  });
  const ia = resolveAuthRedirects({ ...cfg, origin: "https://portal.intelligentanalyticsdm.com" });
  assert.equal(ia.redirectUri, "https://portal.intelligentanalyticsdm.com/auth/callback", "IA unchanged");
  assert.equal(envLine(env, "VITE_BRAND_DEFAULT"), "ia", "the brand switch is still held");
  // The hand-built sign-out returns to the address the person is on.
  assert.match(read("src/auth/pca.ts"), /params\.set\('post_logout_redirect_uri', window\.location\.origin\);/);
});

test("the sign-in app follows the address: IDA settings on the IDA address only, each falling back", () => {
  const shared = {
    VITE_AUTH_CLIENT_ID: "ia-client",
    VITE_AUTH_AUTHORITY: "https://iadmexternalid.ciamlogin.com/dir-1/",
    VITE_AUTH_KNOWN_AUTHORITIES: "iadmexternalid.ciamlogin.com",
    VITE_AUTH_SCOPES: "openid,profile,email,api://api-1/access_as_user",
  };
  const ida = { VITE_AUTH_IDA_CLIENT_ID: "ida-client" };
  // Nothing set for IDA (today): both addresses sign in through the one app.
  assert.deepEqual(authSettingsFor("ida", shared), {
    clientId: "ia-client",
    authority: "https://iadmexternalid.ciamlogin.com/dir-1",
    knownAuthorities: ["iadmexternalid.ciamlogin.com"],
    scopes: ["openid", "profile", "email", "api://api-1/access_as_user"],
    usesIdaApp: false,
  });
  // Recommended option (one directory, IDA's own app + branding theme): only the client id differs.
  const one = authSettingsFor("ida", { ...shared, ...ida });
  assert.equal(one.clientId, "ida-client");
  assert.equal(one.authority, "https://iadmexternalid.ciamlogin.com/dir-1");
  assert.deepEqual(one.scopes, ["openid", "profile", "email", "api://api-1/access_as_user"]);
  assert.equal(one.usesIdaApp, true);
  // The IA address never reads an IDA setting.
  const ia = authSettingsFor("ia", { ...shared, ...ida, VITE_AUTH_IDA_AUTHORITY: "https://other.ciamlogin.com/dir-2" });
  assert.equal(ia.clientId, "ia-client");
  assert.equal(ia.authority, "https://iadmexternalid.ciamlogin.com/dir-1");
  assert.equal(ia.usesIdaApp, false);
  // The other option (a separate IDA directory) is settings only, no code change.
  const sep = authSettingsFor("ida", {
    ...shared, ...ida,
    VITE_AUTH_IDA_AUTHORITY: "https://idaid.ciamlogin.com/dir-2",
    VITE_AUTH_IDA_KNOWN_AUTHORITIES: "idaid.ciamlogin.com",
    VITE_AUTH_IDA_SCOPES: "openid,profile,email,api://api-2/access_as_user",
  });
  assert.deepEqual(sep.knownAuthorities, ["idaid.ciamlogin.com"]);
  assert.equal(sep.authority, "https://idaid.ciamlogin.com/dir-2");
  assert.deepEqual(sep.scopes, ["openid", "profile", "email", "api://api-2/access_as_user"]);
  // A blank IDA setting is unset.
  assert.equal(authSettingsFor("ida", { ...shared, VITE_AUTH_IDA_CLIENT_ID: "  " }).clientId, "ia-client");
});

test("MSAL, the token scopes and sign-out all read the address's sign-in app, never the shared setting directly", () => {
  const pca = read("src/auth/pca.ts");
  assert.match(pca, /const brandAuth = authSettingsFor\(BRAND_KEY, /);
  assert.match(pca, /const clientId = brandAuth\.clientId \|\| undefined;/);
  assert.match(pca, /const authority = brandAuth\.authority \|\| undefined;/);
  assert.match(pca, /const knownAuthorities = brandAuth\.knownAuthorities;/);
  assert.match(pca, /const authority = brandAuth\.authority;\n/, "sign-out ends the session where it began");
  assert.doesNotMatch(pca, /import\.meta\.env\.VITE_AUTH_(CLIENT_ID|AUTHORITY|KNOWN_AUTHORITIES|SCOPES)\b/);
  const msal = read("src/auth/msalConfig.ts");
  assert.match(msal, /export const authScopes = authSettingsFor\(\s*BRAND_KEY,/);
  assert.doesNotMatch(msal, /import\.meta\.env\.VITE_AUTH_SCOPES/);
  // Production ships dark: the IDA app id is empty until the switch.
  assert.equal(envLine(read(".env.production"), "VITE_AUTH_IDA_CLIENT_ID"), "");
});

test("the installed app on app.getida.ai is IDA's (service worker host list)", () => {
  assert.match(read("public/sw.js"), /const IDA_HOSTS = \[[^\]]*'app\.getida\.ai'/);
});
