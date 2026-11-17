// lib/workerAvailability.ts - saving a crew member's weekly availability (OLIVER > Team > Workers > a worker >
// Weekly availability > Save).
//
// D-OLIVER-WORKER-AVAILABILITY-SAVE-WRONG-VERB (found 17 Nov 2026 reading code for
// SCOPE_IDA_WORKS_IN_CLIENT_BUSINESS): the page sent POST /availability/workers/:id and oliver-api only has
// GET and PUT there (routes/availability.js), so a new worker with hours, and every edit of an existing worker,
// failed on this call after the worker row itself had saved. The save is a PUT that replaces the whole week.
// One function, so the verb and the body's shape are in one place a test can hold (test/worker-availability.test.mjs).

export type AvailabilitySlotLike = { day_of_week: number; start_time: string; end_time: string };

/** The path oliver-api serves (GET reads the week, PUT replaces it). PURE. */
export const availabilityPath = (workerId: string): string => `/availability/workers/${workerId}`;

/** The body oliver-api reads: { slots: [{ dayOfWeek, startTime, endTime }] }. PURE. */
export function availabilityBody(slots: AvailabilitySlotLike[]): { slots: { dayOfWeek: number; startTime: string; endTime: string }[] } {
  return { slots: (slots || []).map((s) => ({ dayOfWeek: s.day_of_week, startTime: s.start_time, endTime: s.end_time })) };
}

/** Replace the worker's week. PUT, never POST (there is no POST route). */
export function saveWorkerAvailability(api: { put: <T>(path: string, body?: unknown) => Promise<T> }, workerId: string, slots: AvailabilitySlotLike[]): Promise<unknown> {
  return api.put<unknown>(availabilityPath(workerId), availabilityBody(slots));
}
