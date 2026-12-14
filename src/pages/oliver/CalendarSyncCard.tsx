/**
 * CalendarSyncCard — OLIVER > Booking > Calendar sync (B4).
 *
 * One row per calendar a business can connect: Microsoft 365 and Google.
 * A business often has both — the company runs on Microsoft and the owner's
 * own diary lives in Google — so this is two independent rows, not a choice
 * between two options. Availability subtracts the busy time from every
 * connected calendar at once.
 *
 * Three things this card has to get right, all of them learned the hard way:
 *
 *   1. "Connected" must mean connected. A connection whose token renewal has
 *      failed still has a row in the database, and the old card rendered that
 *      as a green tick while the owner's real meetings had quietly stopped
 *      being excluded. Every row renders the backend's `status` word, and
 *      needs_reconnect is amber with the reason underneath.
 *
 *   2. "Not connected" and "cannot be connected yet" are different sentences.
 *      Until the one-time Google console step is done, pressing Connect can
 *      only ever land on a Google error page. When the API says Google is not
 *      configured the button is disabled and the card says so in words the
 *      owner can act on — or, more usefully, forward.
 *
 *   3. The word is Business, never tenant.
 *
 * "Add bookings to my calendar" (16 Nov 2026, board 96E72404): one switch on
 * each connected row, OFF by default. On, IDA writes bookings and jobs to that
 * calendar and reads moves back (oliver-api lib/calendarTwoWay.js). Turning it
 * on over a read-only grant sends the owner through consent once more with
 * the write permission added; nothing is written until that comes back.
 */
import { useCallback, useEffect, useState } from "react";
import { HOME_TEAM } from "../../config/featureFlags";
import { RefreshCw, AlertTriangle, Check } from "lucide-react";
import {
  type CalendarProvider, type CalendarStatus, type GoogleCalendarOption,
  PROVIDER_LABEL, GOOGLE_NOT_CONFIGURED_FALLBACK,
  toRows, isProviderUnavailable, errorMessageOf,
  writeSwitchState, writeOutcomeMessage,
} from "../../lib/calendarConnections";

interface Api {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  put: <T>(path: string, body: unknown) => Promise<T>;
  del: <T>(path: string) => Promise<T>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
export function CalendarSyncCard({ api }: { api: Api }) {
  const { get, post, put, del } = api;

  const [status, setStatus] = useState<CalendarStatus | null>(null);
  const [busy, setBusy] = useState<CalendarProvider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Google calendar picker
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerSaving, setPickerSaving] = useState(false);
  const [options, setOptions] = useState<GoogleCalendarOption[]>([]);
  const [picked, setPicked] = useState<string[]>([]);

  const reload = useCallback(async () => {
    try {
      setStatus(await get<CalendarStatus>("/booking/calendar/status"));
    } catch {
      // A booking page that has never had a calendar connected 404s here on
      // some older tenants. Absence of a connection is not an error worth a
      // red banner over the whole page.
      setStatus({ connections: [] });
    }
  }, [get]);

  useEffect(() => { void reload(); }, [reload]);

  // The OAuth callback sends the owner back here carrying the outcome. Read
  // it once, show it, and strip it from the URL so a refresh does not replay
  // a stale "connected" or a stale error.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const outcome = params.get("calendar");
    if (!outcome) return;
    const provider = params.get("provider");
    const label = provider === "google" ? "Google Calendar" : "Microsoft 365";
    // Back from the consent screen the switch sent them to: say whether the
    // permission to add events came back with it.
    const writeMsg = outcome === "connected" ? writeOutcomeMessage(params.get("write"), label) : null;
    if (writeMsg?.kind === "notice") {
      setNotice(writeMsg.text);
    } else if (writeMsg?.kind === "error") {
      setError(writeMsg.text);
    } else if (outcome === "connected") {
      setNotice(`${label} connected.`);
    } else if (outcome === "error") {
      setError(params.get("message") || `${label} could not be connected.`);
    }
    params.delete("calendar"); params.delete("provider");
    params.delete("code"); params.delete("message"); params.delete("write");
    const qs = params.toString();
    window.history.replaceState({}, "", window.location.pathname + (qs ? `?${qs}` : ""));
    void reload();
  }, [reload]);

  const rows = toRows(status);
  const googleUnavailableReason =
    status?.google_available === false ? (status?.google_unavailable_reason || null) : null;

  async function connect(provider: CalendarProvider) {
    setBusy(provider); setError(null); setNotice(null);
    try {
      const path = provider === "google"
        ? "/booking/calendar/google/connect"
        : "/booking/calendar/microsoft365/connect";
      const r = await post<{ auth_url: string }>(path, {});
      window.location.href = r.auth_url;
    } catch (e) {
      // The one case an owner can do something about: the Google console step
      // has not been done. Print the sentence the API sent, verbatim.
      setError(errorMessageOf(e, "Could not start the connection. Please try again."));
      setBusy(null);
    }
  }

  async function disconnect(provider: CalendarProvider) {
    const label = PROVIDER_LABEL[provider];
    if (!window.confirm(
      `Disconnect ${label}? New bookings will stop avoiding the times you are busy there.`,
    )) return;
    setBusy(provider); setError(null); setNotice(null);
    try {
      await del(provider === "google" ? "/booking/calendar/google" : "/booking/calendar/microsoft365");
      setPickerOpen(false);
      setNotice(`${label} disconnected.`);
      await reload();
    } catch (e) {
      setError(errorMessageOf(e, `Could not disconnect ${label}.`));
    } finally {
      setBusy(null);
    }
  }

  /** "Add bookings to my calendar". On over a read-only grant: the API
   *  answers with a consent link and the owner goes to give the permission;
   *  the switch goes on when they come back with it. Off: nothing is deleted
   *  from the calendar, the events there simply stop being kept in step. */
  async function setWrite(provider: CalendarProvider, enabled: boolean) {
    setBusy(provider); setError(null); setNotice(null);
    const label = PROVIDER_LABEL[provider];
    try {
      const r = await put<{ write_bookings: boolean; needs_permission?: boolean; auth_url?: string }>(
        `/booking/calendar/${provider}/write`, { enabled },
      );
      if (r.needs_permission && r.auth_url) {
        window.location.href = r.auth_url;
        return;
      }
      setNotice(enabled
        ? `Bookings and jobs will now be added to ${label}.`
        : `Bookings are no longer added to ${label}. Events already there stay where they are.`);
      await reload();
    } catch (e) {
      setError(errorMessageOf(e, "Could not change that setting. Please try again."));
    } finally {
      setBusy(null);
    }
  }

  async function openPicker() {
    setPickerOpen(true); setPickerLoading(true); setError(null);
    try {
      const r = await get<{ calendars: GoogleCalendarOption[]; selected_calendar_ids: string[] }>(
        "/booking/calendar/google/calendars",
      );
      setOptions(r.calendars || []);
      setPicked((r.calendars || []).filter((c) => c.selected).map((c) => c.id));
    } catch (e) {
      setPickerOpen(false);
      setError(errorMessageOf(e, "Could not load your Google calendars."));
    } finally {
      setPickerLoading(false);
    }
  }

  async function savePicker() {
    setPickerSaving(true); setError(null);
    try {
      await put("/booking/calendar/google/calendars", { calendar_ids: picked });
      setPickerOpen(false);
      setNotice("Saved. OLIVER will hide the times you are busy on those calendars.");
      await reload();
    } catch (e) {
      setError(errorMessageOf(e, "Could not save your calendar choice."));
    } finally {
      setPickerSaving(false);
    }
  }

  function togglePick(id: string) {
    setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  /** The name the owner gave a calendar, when we know it; the raw id otherwise
   *  (before the picker has ever been opened we only have ids). */
  function calendarLabel(id: string) {
    return options.find((o) => o.id === id)?.summary || id;
  }

  return (
    <section className="mb-5 rounded-xl border border-slate-200 bg-white p-5" data-tour="oliver-booking-calendar-sync">
      <div className="mb-4 flex items-start gap-2">
        <div className="rounded-md bg-amber-100 text-amber-700 p-1.5 mt-0.5">
          <RefreshCw className="h-4 w-4" />
        </div>
        <div className="flex-1">
          <h2 className="text-base font-semibold text-slate-900">Calendar sync</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Connect the calendars you already use and OLIVER will hide the times you are
            already busy. Read-only unless you switch on Add bookings to my calendar: until then
            OLIVER never adds, moves or deletes anything on your calendar.
          </p>
        </div>
      </div>

      {notice && (
        <div className="mb-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {notice}
        </div>
      )}
      {error && (
        <div className="mb-3 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-px" />
          <span>{error}</span>
        </div>
      )}

      <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
        {rows.map((row) => {
          const connected = row.status !== null;
          const needsReconnect = row.status === "needs_reconnect";
          const unavailable = isProviderUnavailable(row, status);
          const working = busy === row.provider;

          return (
            <div key={row.provider} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">{row.provider_label}</span>
                    {connected && !needsReconnect && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <Check className="h-3 w-3" /> Connected
                      </span>
                    )}
                    {needsReconnect && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <AlertTriangle className="h-3 w-3" /> Needs reconnect
                      </span>
                    )}
                    {!connected && !unavailable && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        Not connected
                      </span>
                    )}
                    {unavailable && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                        Not available yet
                      </span>
                    )}
                  </div>

                  {connected && (
                    <div className="mt-1 text-xs text-slate-600">
                      <div>{row.account_email}</div>
                      {row.provider === "google" && row.calendars.length > 0 && (
                        <div className="mt-0.5 text-slate-500">
                          {row.calendars.length === 1
                            ? `Calendar: ${calendarLabel(row.calendars[0])}`
                            : `Calendars: ${row.calendars.map(calendarLabel).join(", ")}`}
                        </div>
                      )}
                      <div className="mt-0.5 text-slate-400">
                        {row.last_refreshed_at
                          ? `Last refreshed ${new Date(row.last_refreshed_at).toLocaleString()}`
                          : "Not refreshed yet"}
                      </div>
                    </div>
                  )}

                  {needsReconnect && (
                    <div className="mt-1 text-xs text-amber-800">
                      OLIVER can no longer read this calendar, so busy times are not being
                      hidden. Reconnect to fix it.
                      {row.last_refresh_error && (
                        <span className="block text-amber-700/80 mt-0.5">{row.last_refresh_error}</span>
                      )}
                    </div>
                  )}

                  {/* Add bookings to my calendar: OFF by default (board 96E72404). */}
                  {connected && !needsReconnect && (() => {
                    const ws = writeSwitchState(row);
                    const on = ws !== "off";
                    return (
                      <div className="mt-2 max-w-lg" data-tour="oliver-booking-calendar-write">
                        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
                          <input
                            type="checkbox"
                            role="switch"
                            aria-checked={on}
                            checked={on}
                            disabled={working}
                            // Needs permission: a click asks for it (the API answers with the
                            // consent link) rather than switching it off.
                            onChange={() => void setWrite(row.provider, ws === "needs_permission" ? true : !on)}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                          <span className="font-medium">Add bookings to my calendar</span>
                        </label>
                        <div className="mt-0.5 pl-6 text-xs text-slate-500">
                          {ws === "on" && "Bookings and jobs show on this calendar. Move one there and it moves here too, when the new time is free."}
                          {ws === "off" && "Off: bookings stay in OLIVER only."}
                        </div>
                        {ws === "needs_permission" && (
                          <div className="mt-0.5 pl-6 text-xs text-amber-800">
                            Needs your permission to add events. Click the switch and allow it.
                          </div>
                        )}
                        {ws === "on" && row.last_push_error && (
                          <div className="mt-0.5 pl-6 text-xs text-amber-800">
                            The last update to this calendar did not go through. It tries again every 10 minutes.
                          </div>
                        )}
                        {on && row.last_calendar_note && (
                          <div className="mt-0.5 pl-6 text-xs text-amber-800">{row.last_calendar_note}</div>
                        )}
                      </div>
                    );
                  })()}

                  {/* The one-time Google console step. Plain words, and the same
                      sentence the API sends, so support and the owner see one
                      message rather than two. */}
                  {unavailable && (
                    <div className="mt-1 max-w-lg text-xs text-slate-600">
                      {googleUnavailableReason || GOOGLE_NOT_CONFIGURED_FALLBACK}.
                      {" "}Nothing for you to do: we will turn it on.
                    </div>
                  )}

                  {!connected && !unavailable && (
                    <div className="mt-1 max-w-lg text-xs text-slate-600">
                      {row.provider === "google"
                        ? "OLIVER will read only when you are free or busy: never what your meetings are."
                        : HOME_TEAM
                          // 12 Dec 2026: Home > Calendar shows the meetings themselves, read live (oliver-api
                          // lib/calendarEvents.js), so "busy times only" would no longer be true.
                          ? "OLIVER reads your busy times to keep them off your booking page, and Home > Calendar shows your meetings without storing them. It never creates or changes events unless you switch that on."
                          : "OLIVER reads your busy times only, and never creates or changes events unless you switch that on."}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {connected && row.provider === "google" && (
                    <button
                      type="button"
                      onClick={() => (pickerOpen ? setPickerOpen(false) : void openPicker())}
                      disabled={working}
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                    >
                      {pickerOpen ? "Close" : "Choose calendars"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void connect(row.provider)}
                    disabled={working || unavailable}
                    className={
                      connected
                        ? "rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                        : row.provider === "google"
                          ? "whitespace-nowrap rounded-md bg-[#1a73e8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1765cc] disabled:opacity-50"
                          : "whitespace-nowrap rounded-md bg-[#0078D4] px-4 py-2 text-sm font-semibold text-white hover:bg-[#106EBE] disabled:opacity-50"
                    }
                  >
                    {working
                      ? "Working…"
                      : connected
                        ? "Reconnect"
                        : `Connect ${row.provider_label}`}
                  </button>
                  {connected && (
                    <button
                      type="button"
                      onClick={() => void disconnect(row.provider)}
                      disabled={working}
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
                    >
                      Disconnect
                    </button>
                  )}
                </div>
              </div>

              {/* Google calendar picker — which calendars mean "I am busy". */}
              {row.provider === "google" && connected && pickerOpen && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {pickerLoading ? (
                    <div className="text-xs text-slate-500">Loading your calendars…</div>
                  ) : (
                    <>
                      <div className="mb-2 text-xs font-semibold text-slate-700">
                        Which calendars mean you are busy?
                      </div>
                      <div className="max-h-56 space-y-1 overflow-y-auto">
                        {options.map((opt) => (
                          <label key={opt.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm text-slate-700 hover:bg-white">
                            <input
                              type="checkbox"
                              checked={picked.includes(opt.id)}
                              onChange={() => togglePick(opt.id)}
                              className="h-4 w-4 rounded border-slate-300"
                            />
                            <span className="truncate">{opt.summary}</span>
                            {opt.primary && (
                              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">Main</span>
                            )}
                          </label>
                        ))}
                        {options.length === 0 && (
                          <div className="text-xs text-slate-500">No calendars on this account.</div>
                        )}
                      </div>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void savePicker()}
                          disabled={pickerSaving}
                          className="rounded-md bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                        >
                          {pickerSaving ? "Saving…" : "Save"}
                        </button>
                        <span className="text-[11px] text-slate-500">
                          {picked.length === 0
                            ? "None ticked: your main calendar will be used."
                            : `${picked.length} selected`}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
