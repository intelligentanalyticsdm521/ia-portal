// ClientAccessPage (v2) - Consulting > Access, "Who can work in your account"
// (approved client mockup, 17 Nov 2026, question C5: "Yes, with the people's
// names, the plain-English log and Turn off (with a confirm)"). The old
// "{agency} Access" page was written for clients but redirected them away; this
// is that page in the client menu. Every old row is kept (scope C11.1-C11.6):
// the managed banner (now naming the people), the off banner, Enable managed
// consulting, Turn off with an in-page confirm, and the log with its empty state.
//
// platform-api: GET/POST /consulting/managed, GET /consulting/access-log (the
// log is for the business's admins; anyone else sees the banner only).
import { useCallback, useEffect, useState } from "react";
import { useMsal } from "@azure/msal-react";
import { ShieldCheck, ShieldOff } from "lucide-react";
import { useActiveAccount } from "../../../auth/useAccessToken";
import { acquireApiToken } from "../../../lib/msalToken";
import { useAppState } from "../../../app/AppState";
import { getConsultingAccessLog, getConsultingManaged, setConsultingManaged, type ConsultingAccessEntry } from "../../../lib/platformApi";
import { useAgencyName, fillAgency } from "../../../lib/agencyName";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { accessActionWords, splitAccessLog, accessDetailWords, dayWords, namesWords, timeWords } from "../../../lib/consultingClient";
import { PLATFORM_ACCENT } from "../../../config/productTheme";
import { ErrorCard, Loading, PageHeading } from "../../../components/consulting/v2/ClientBits";

function whenWords(iso: string): string {
  const day = dayWords(iso);
  if (day === "today") return `Today ${timeWords(iso)}`;
  if (day === "yesterday") return `Yesterday ${timeWords(iso)}`;
  return day;
}

export function ClientAccessPage() {
  const agencyName = useAgencyName();
  const { instance } = useMsal();
  const account = useActiveAccount();
  const { active, bootstrap } = useAppState();
  const [managed, setManaged] = useState(false);
  const [people, setPeople] = useState<string[]>([]);
  const [count, setCount] = useState(0);
  const [entries, setEntries] = useState<ConsultingAccessEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const tid = active?.tenant?.tenantId;

  const load = useCallback(async () => {
    if (!account || !tid) return;
    setError(null);
    try {
      const token = await acquireApiToken(instance, account);
      const base = import.meta.env.VITE_PLATFORM_API_BASE_URL;
      const [m, log] = await Promise.all([
        getConsultingManaged({ baseUrl: base, bearerToken: token, tenantId: tid }),
        getConsultingAccessLog({ baseUrl: base, bearerToken: token, tenantId: tid }).catch(() => ({ entries: [] as ConsultingAccessEntry[] })),
      ]);
      setManaged(!!m.managed);
      setCount(m.activeGrants || 0);
      setPeople((m.people || []).map((x) => x.name || "").filter(Boolean));
      setEntries(log.entries || []);
    } catch (e) { setError(apiErrorMessage(e)); }
    finally { setLoading(false); }
  }, [account, tid, instance]);
  useEffect(() => { void load(); }, [load]);

  async function toggle(next: boolean) {
    if (!account || !tid) return;
    setBusy(true); setError(null);
    try {
      const token = await acquireApiToken(instance, account);
      await setConsultingManaged({ baseUrl: import.meta.env.VITE_PLATFORM_API_BASE_URL, bearerToken: token, tenantId: tid, enabled: next });
      setConfirming(false);
      await load();
    } catch (e) { setError(apiErrorMessage(e)); }
    finally { setBusy(false); }
  }

  if (loading) return <Loading what="who can work in your account" />;
  if (error && !entries.length && !managed) return <ErrorCard what="who can work in your account" message={error} onRetry={() => { setLoading(true); void load(); }} />;

  const { agency: agencyEntries, mine: myEntries } = splitAccessLog(entries, bootstrap?.user?.email || account?.username);
  const n = people.length || count;
  const firstNames = people.map((p) => p.split(" ")[0]);

  return (
    <div className="space-y-3">
      <PageHeading title="Who can work in your account" sub={fillAgency("Full transparency on the consulting {agency} does for you.", agencyName)} />

      {managed ? (
        <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800" data-tour="consulting-access-banner" data-parity="C11.1 C11.2">
          <ShieldCheck className="mt-0.5 h-4 w-4 flex-none" />
          <span>
            {fillAgency("{agency} is managing consulting on your account", agencyName)}
            {n > 0 ? <>: <span data-tour="consulting-access-people"><b>{n} {n === 1 ? "person" : "people"}</b>{people.length ? `, ${namesWords(people)}` : ""}</span>.</> : "."}
          </span>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm text-slate-700" data-tour="consulting-access-banner" data-parity="C11.3">
          <ShieldOff className="mt-0.5 h-4 w-4 flex-none" />
          <span>{fillAgency("Managed consulting is off. {agency} cannot access this account.", agencyName)}</span>
        </div>
      )}

      {managed ? (
        !confirming ? (
          <button type="button" data-tour="consulting-access-turn-off" onClick={() => setConfirming(true)} disabled={busy}
            className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50">
            Turn off and remove their access
          </button>
        ) : (
          <div className="space-y-2 rounded-xl border border-rose-300 bg-white p-3" data-tour="consulting-access-confirm" data-parity="C11.4">
            <b className="text-sm text-slate-900">Turn off managed consulting?</b>
            <p className="text-xs text-slate-600">
              {firstNames.length ? `${namesWords(firstNames)} lose` : fillAgency("{agency} loses", agencyName)} access to your account right away. Work in progress stops until you turn it back on.
            </p>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void toggle(false)} disabled={busy} className="rounded-md bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">
                {busy ? "Working…" : "Yes, turn it off"}
              </button>
              <button type="button" onClick={() => setConfirming(false)} disabled={busy} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">Keep it on</button>
            </div>
          </div>
        )
      ) : (
        <button type="button" onClick={() => void toggle(true)} disabled={busy} data-parity="C11.5" data-tour="consulting-access-enable"
          className="rounded-md px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50" style={{ background: PLATFORM_ACCENT }}>
          {busy ? "Working…" : "Enable managed consulting"}
        </button>
      )}
      {error && <div className="text-[11px] text-rose-700">{error}</div>}

      <section className="rounded-xl border border-slate-200 bg-white p-3" data-tour="consulting-access-log" data-parity="C11.6">
        <h3 className="mb-2 text-sm font-bold text-slate-900">{fillAgency("Everything {agency} did in your account", agencyName)}</h3>
        {agencyEntries.length === 0 ? (
          <div className="py-4 text-center text-sm text-slate-500">{fillAgency("No access by {agency} recorded.", agencyName)}</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="hidden text-left text-[10px] uppercase tracking-wider text-slate-500 md:table-header-group">
              <tr><th className="py-1.5 pr-3">When</th><th className="py-1.5 pr-3">Who</th><th className="py-1.5 pr-3">What</th><th className="py-1.5">Detail</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {agencyEntries.map((e, i) => (
                <tr key={i} className="block py-1.5 md:table-row">
                  <td className="block whitespace-nowrap pr-3 text-xs text-slate-500 md:table-cell md:py-1.5">{whenWords(e.occurred_at)}</td>
                  <td className="block pr-3 text-slate-800 md:table-cell md:py-1.5">{e.user_name || e.user_email || "Someone from your agency"}</td>
                  <td className="block pr-3 md:table-cell md:py-1.5"><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">{accessActionWords(e.action, e.summary)}</span></td>
                  <td className="block text-xs text-slate-600 md:table-cell md:py-1.5">{accessDetailWords(e.action, e.summary) || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {myEntries.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-2" data-tour="consulting-access-mine">
            <h4 className="mb-1 text-xs font-bold text-slate-700">What you changed</h4>
            <ul className="space-y-0.5 text-xs text-slate-600">
              {myEntries.map((e, i) => (
                <li key={i}><span className="text-slate-500">{whenWords(e.occurred_at)}</span>{" · "}You: {accessActionWords(e.action, e.summary)}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

export default ClientAccessPage;
