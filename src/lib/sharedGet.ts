// sharedGet: one network read per identical GET while it is in flight.
//
// Command Center load, 15 Nov 2026 (production, one business): the page made
// about 20 API calls and the services database sat at 100% DTU during every
// load. Two of the slowest were asked TWICE at the same moment by two parts of
// the same screen: LUMEN /api/v1/walkthrough/tasks (the header strip and the
// dashboard card) and /api/v1/leadgen/access (the rail, the menu and search).
// The owner keeps the database as it is, so the fix is fewer calls.
//
// Two callers that ask the same URL, as the same business, with the same
// headers, while the first answer is still on its way, now share that one
// answer. Each caller still parses its OWN copy of the body (the text is
// shared, never the parsed object), so one screen changing what it got can
// never change what another screen got. Nothing is kept after the answer
// arrives: the next ask after that is a new request, exactly as before.

export interface RawResponse {
  ok: boolean;
  status: number;
  text: string;
}

const inflight = new Map<string, Promise<RawResponse>>();

/**
 * Run `read` for `key`, or join the read already in flight for that key.
 * The key must name everything the answer depends on (URL, business, headers).
 */
export function sharedGet(key: string, read: () => Promise<RawResponse>): Promise<RawResponse> {
  const existing = inflight.get(key);
  if (existing) return existing;
  const p = read().finally(() => {
    if (inflight.get(key) === p) inflight.delete(key);
  });
  inflight.set(key, p);
  return p;
}

/** Reads in flight right now (test seam). */
export function sharedGetInflight(): number {
  return inflight.size;
}
