// lib/robotCheck.ts - the invisible person check on the ARION Free sign-up and Report this site
// (MOCKUP_FREE_SITES_2026-11-10 screens 1 and 3: "A quick check that you are a person runs in the
// background (nothing to click)"). It is the platform's own self-hosted ALTCHA (arion-api
// lib/formRobotCheck.js, PBKDF2/SHA-256 proof of work): the page fetches a signed challenge from
// arion-api GET /public/free-sites/challenge, the browser works it out with Web Crypto while the
// visitor types, and the answer goes with the form. The same steps as Ask IDA's browser code
// (arion-api lib/askIda/ask-ida.browser.js solve()).
//
// solveChallenge is PURE apart from crypto.subtle, so a test can run it under node.

export interface AltchaChallenge {
  parameters?: {
    algorithm?: string;
    nonce?: string;
    salt?: string;
    keyPrefix?: string;
    keyLength?: number;
    cost?: number;
    [k: string]: unknown;
  };
  [k: string]: unknown;
}

const HASHES: Record<string, string> = { "PBKDF2/SHA-256": "SHA-256", "PBKDF2/SHA-384": "SHA-384", "PBKDF2/SHA-512": "SHA-512" };

function hexBytes(h: string): Uint8Array<ArrayBuffer> {
  const pairs = String(h || "").match(/../g) || [];
  const out = new Uint8Array(new ArrayBuffer(pairs.length));
  pairs.forEach((x, i) => { out[i] = parseInt(x, 16); });
  return out;
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

function base64(text: string): string {
  if (typeof btoa === "function") return btoa(unescape(encodeURIComponent(text)));
  // node (tests)
  return (globalThis as unknown as { Buffer: { from(s: string, e: string): { toString(e: string): string } } }).Buffer.from(text, "utf8").toString("base64");
}

/**
 * Work out one challenge. Returns the answer the server checks (base64 JSON of
 * { challenge, solution: { counter, derivedKey } }), or null when it cannot be done here.
 */
export async function solveChallenge(ch: AltchaChallenge, { maxCounter = 2_000_000, subtle = globalThis.crypto?.subtle } = {}): Promise<string | null> {
  const P = ch?.parameters || {};
  const hash = HASHES[String(P.algorithm || "")];
  if (!hash || !subtle || !P.nonce || !P.salt || !P.cost) return null;
  const nonce = hexBytes(P.nonce);
  const salt = hexBytes(P.salt);
  const prefix = String(P.keyPrefix || "").toLowerCase();
  const bits = (P.keyLength || 32) * 8;
  const buf = new Uint8Array(new ArrayBuffer(nonce.length + 4));
  const view = new DataView(buf.buffer);
  buf.set(nonce);
  for (let n = 0; n <= maxCounter; n++) {
    view.setUint32(nonce.length, n, false);
    const key = await subtle.importKey("raw", buf, "PBKDF2", false, ["deriveBits"]);
    const derived = toHex(await subtle.deriveBits({ name: "PBKDF2", hash, salt, iterations: Number(P.cost) }, key, bits));
    if (derived.startsWith(prefix)) return base64(JSON.stringify({ challenge: ch, solution: { counter: n, derivedKey: derived } }));
  }
  return null;
}

/**
 * Fetch a challenge and work it out. null when the server has no check switched on (204) or the
 * browser cannot do it: the server then decides (production refuses a free sign-up without it).
 */
export async function personCheck(apiBase: string, scope: "signup" | "report", fetchImpl: typeof fetch = fetch): Promise<string | null> {
  try {
    const r = await fetchImpl(`${apiBase.replace(/\/+$/, "")}/public/free-sites/challenge?scope=${scope}`, { cache: "no-store" });
    if (r.status === 204 || !r.ok) return null;
    const j = await r.json();
    const ch: AltchaChallenge | null = j?.parameters ? j : j?.data?.challenge || j?.challenge || null;
    return ch ? await solveChallenge(ch) : null;
  } catch {
    return null;
  }
}

/** The hidden field's name (arion-api lib/freeSites/signup.js TRAP_FIELD). A person never fills it. */
export const TRAP_FIELD = "company_website";
