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

export default { parseHtaccess, redirectFor, siteFromHost };
