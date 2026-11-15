// scripts/design/devPublishRoutes.mjs: what the dev publish target
// (scripts/design/dev-publish.mjs, 127.0.0.1:5190) needs to answer a published
// static site the way its host does. Pure, so the tests can read it.
//
// A static publish (arion-api lib/sitePublish/transforms.js htaccess) writes the
// site's redirects (SEO > Redirects & 404s) and its 404 page into .htaccess,
// which LiteSpeed and Apache read. The dev target served the files only, so on
// dev every redirect answered 404 and a missing page showed the server's own
// "Not found" instead of the site's (found building the IA site, 13 Nov 2026).
//
//   parseHtaccess(text)          -> { rules: [{ re, to, code }], notFound: '/404.html' | null }
//   redirectFor(pathname, rules) -> { to, code } | null
//   siteFromHost(host, exists)   -> '<id>' for http://<id>.localhost:5190/, else null
//   byteRange(header, size)      -> { start, end } for a "Range: bytes=" ask, 'bad' if it cannot be met, null if none

/** The RewriteRule and ErrorDocument lines the publisher writes; anything else is ignored. */
export function parseHtaccess(text) {
  const rules = [];
  let notFound = null;
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    const rw = /^RewriteRule\s+(\S+)\s+(\S+)\s+\[([^\]]*)\]$/.exec(line);
    if (rw) {
      const flags = rw[3].split(',').map((f) => f.trim());
      const r = flags.map((f) => /^R=(\d{3})$/.exec(f)).find(Boolean);
      if (!r) continue;
      let re;
      try { re = new RegExp(rw[1]); } catch { continue; }
      rules.push({ re, to: rw[2], code: Number(r[1]) });
      continue;
    }
    const ed = /^ErrorDocument\s+404\s+(\/\S*)$/.exec(line);
    if (ed) notFound = ed[1];
  }
  return { rules, notFound };
}

/** The first rule that matches the address (Apache matches the path without its leading slash). */
export function redirectFor(pathname, rules) {
  const path = String(pathname || '/').replace(/^\/+/, '');
  for (const r of rules || []) if (r.re.test(path)) return { to: r.to, code: r.code };
  return null;
}

/**
 * http://<id>.localhost:5190/ serves that published site whatever /__site/<id> last picked, so a
 * walk's addresses stay the same while other sites are opened on the same server.
 * `exists(id)` says whether the site's folder is there.
 */
export function siteFromHost(host, exists) {
  const m = /^([a-z0-9-]+)\.localhost(?::\d+)?$/i.exec(String(host || '').trim());
  if (!m) return null;
  const id = m[1].toLowerCase();
  return exists(id) ? id : null;
}

/**
 * A video's "Range: bytes=a-b" ask, as the site's host answers it (LiteSpeed sends 206 with the part). Without it the
 * dev target sent every .mp4 whole, so a video set to load only its length before it plays (preload metadata) pulled
 * the full file on dev (found 15 Nov 2026, getida.ai's demo videos). One range only; anything else is the whole file.
 * @returns {{ start: number, end: number } | 'bad' | null}
 */
export function byteRange(header, size) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || '').trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start;
  let end;
  if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; } // the last N bytes
  else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
  if (start >= size || start > end) return 'bad';
  return { start, end };
}

export default { parseHtaccess, redirectFor, siteFromHost, byteRange };
