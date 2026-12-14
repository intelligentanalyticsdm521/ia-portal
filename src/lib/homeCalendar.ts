// lib/homeCalendar.ts - Home > Calendar with the owner's own calendars (build step 6 of the Home redesign, behind
// HOME_TEAM, 12 Dec 2026). Brandon: "I'd love to sync my outlook calendars and be able to run everything from IDA".
//
// The events come from oliver-api GET /calendar/unified?external=1 (lib/calendarEvents.js there): Outlook meetings
// with their titles, read live and never stored, and Google busy blocks (Google's grant is free/busy, so no titles).
// The connection's state comes from GET /booking/calendar/status, the same answer the booking page's Calendar sync
// card and Automations & Integrations read, so the three never disagree. PURE: no React.
import type { CalendarConnection, CalendarStatus } from "./calendarConnections";

/** The kinds that are the owner's own calendars, not IDA's products. */
export const EXTERNAL_KINDS = Object.freeze(["outlook", "google"] as const);
export type ExternalKind = (typeof EXTERNAL_KINDS)[number];

/** oliver-api's colours for them (lib/calendarEvents.js EXTERNAL_COLORS): Outlook blue, Google busy slate. */
export const OUTLOOK_COLOR = "#0F6CBD";
export const GOOGLE_BUSY_COLOR = "#64748B";
/** A meeting marked Free in Outlook: shown pale, because the booking page treats that time as open. */
export const OUTLOOK_FREE_BACKGROUND = "#DBEAFE";

/** The filter chips: IDA's own products, then each connected calendar. */
export const PRODUCTS_FILTER = "products";
export type CalendarFilterKey = typeof PRODUCTS_FILTER | ExternalKind;

/**
 * Where the owner connects or reconnects their calendar: the Calendar sync window itself (OLIVER > Booking, opened by
 * ?calendar=open). Automations & Integrations > Connections > Integrations > Microsoft 365 calendar sends the owner
 * to the same page (integrationsHub.ts row ms_calendar, `to: BOOKING`), one click short of the window; clicked
 * 12 Dec 2026, so Home goes straight to the window. CalendarSyncCard reads and clears the word without a message.
 */
export const CALENDAR_SYNC_ROUTE = "/app/services/oliver_booking?calendar=open";

/** Which filter chip an event belongs to. */
export function filterKeyOf(kind: string): CalendarFilterKey {
  return (EXTERNAL_KINDS as readonly string[]).includes(kind) ? (kind as ExternalKind) : PRODUCTS_FILTER;
}

/** The events the chips leave showing. */
export function visibleEvents<T extends { kind: string }>(events: readonly T[], hidden: ReadonlySet<CalendarFilterKey>): T[] {
  return hidden.size ? events.filter((e) => !hidden.has(filterKeyOf(e.kind))) : [...events];
}

/** One live read's outcome per provider, from /calendar/unified's external_calendars (absent on an older API). */
export interface ExternalCalendarRead {
  provider: "microsoft365" | "google";
  status: "connected" | "needs_reconnect" | null;
  read: "ok" | "failed";
}

export type OutlookLineState = "checking" | "not_connected" | "connected" | "reconnect" | "unreadable" | "unknown";

export interface OutlookLine {
  state: OutlookLineState;
  text: string;
  /** The link's words; the link goes to CALENDAR_SYNC_ROUTE. Null while checking. */
  linkLabel: string | null;
}

function connectionsOf(s: CalendarStatus | null | undefined): CalendarConnection[] {
  if (!s) return [];
  if (Array.isArray(s.connections)) return s.connections;
  return s.connected
    ? [{ provider: "microsoft365", provider_label: "Microsoft 365", account_email: s.account_email ?? null, status: s.status ?? "connected", last_refreshed_at: s.last_refreshed_at ?? null, last_refresh_error: s.last_refresh_error ?? null, calendars: [], is_configured: true }]
    : [];
}

/**
 * The line above the calendar about the owner's Outlook: connected, needs reconnecting, connected but not readable
 * just now, or not connected. `status` undefined = still checking; null = the check failed.
 */
export function outlookLine(status: CalendarStatus | null | undefined, reads?: readonly ExternalCalendarRead[] | null): OutlookLine {
  if (status === undefined) return { state: "checking", text: "Checking your Outlook calendar…", linkLabel: null };
  if (status === null) {
    return { state: "unknown", text: "Your Outlook calendar's connection could not be checked just now.", linkLabel: "Open Microsoft 365 calendar" };
  }
  const ms = connectionsOf(status).find((c) => c.provider === "microsoft365");
  const read = (reads || []).find((r) => r.provider === "microsoft365");
  if (!ms) {
    return { state: "not_connected", text: "Your Outlook calendar is not connected. Connect it to see your meetings here.", linkLabel: "Connect Microsoft 365 calendar" };
  }
  if (ms.status === "needs_reconnect" || read?.status === "needs_reconnect") {
    return { state: "reconnect", text: "Outlook needs reconnecting: your meetings can't be read until you reconnect it.", linkLabel: "Reconnect" };
  }
  if (read?.read === "failed") {
    return { state: "unreadable", text: "Outlook is connected, but your meetings could not be read just now. Try again in a minute.", linkLabel: "Open Microsoft 365 calendar" };
  }
  const who = ms.account_email ? ` (${ms.account_email})` : "";
  return {
    state: "connected",
    text: `Outlook connected${who}. Meetings marked Free in Outlook show pale here and stay open for bookings.`,
    linkLabel: "Manage",
  };
}

/** Whether Google is connected, so its chip shows. */
export function googleConnected(status: CalendarStatus | null | undefined): boolean {
  return connectionsOf(status).some((c) => c.provider === "google" && c.status === "connected");
}
