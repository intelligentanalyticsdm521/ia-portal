// socialGrant.ts: what a social connection's stored grant can and cannot do.

export interface SocialGrant {
  platform: string;
  status: string;
  scopes_granted: string | null;
}

/**
 * Facebook post numbers (views, reactions, clicks) need Meta's read_insights,
 * which the Facebook connect asks only since 16 Nov 2026 (platform-api
 * e8bfb4e, Meta App Review decision A4). A Facebook connection whose stored
 * grant lacks it publishes fine but its post numbers stay empty, so the
 * Social Channels card asks for one reconnect. Only Facebook: Instagram
 * numbers use instagram_manage_insights, which its connect has always asked.
 */
export function needsPostNumbersReconnect(connection: SocialGrant | null): boolean {
  if (!connection || connection.platform !== "facebook" || connection.status !== "active") return false;
  const granted = String(connection.scopes_granted || "").split(/[\s,]+/).filter(Boolean);
  return !granted.includes("read_insights");
}
