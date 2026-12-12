// The brand terms of ONE business, read from its own site domain. A search query
// counts as "brand" only when it names this business (its domain label), never a
// fixed company's words.

/** "www.acme-plumbing.com" -> "acmeplumbing"; null when there is no usable domain. */
export function brandKeyFromDomain(siteDomain?: string | null): string | null {
  const host = String(siteDomain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#:]/)[0];
  const label = host.split('.')[0] || '';
  const key = label.replace(/[^a-z0-9]/g, '');
  return key.length >= 3 ? key : null;
}

/** True when the query names the business (spaces and dashes ignored). False when the domain is unknown. */
export function isBrandQuery(query: unknown, siteDomain?: string | null): boolean {
  const key = brandKeyFromDomain(siteDomain);
  if (!key) return false;
  return String(query || '').toLowerCase().replace(/[^a-z0-9]/g, '').includes(key);
}
