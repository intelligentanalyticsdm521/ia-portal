// ConnectYourAiView - Settings > IDA > Connect your AI (16 Nov 2026, step 1 of
// knowledge-base/walks/MOCKUP_CONNECT_YOUR_AI_2026-11-10.html; PLAN_IDA_WORK row 2.6).
//
//   Your connector address   the address the owner pastes into their own AI app (LUMEN's
//                            MCP_RESOURCE_URL, read from GET /argus/connect-ai; never typed here), Copy.
//   Three cards              where each of the customer's own AI apps adds a connector.
//   Connected apps           App, Person, Can, Connected, Last used, Disconnect (platform-api
//                            /me/connected-ai); "Disconnect stops the app within 15 minutes."
//   What your AI may do      the same rules as IDA: a link to Settings > IDA > What IDA may do.
//
// Shown only where THE SWITCH is on (the menu row hides otherwise); opened anyway (a saved link), it
// says it is not switched on and shows nothing else. All words are in lib/connectYourAi.ts. Its own
// file so test/connect-your-ai-screens.test.mjs can render it with a stand-in api.
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { TONE } from "../../config/productTheme";
import {
  ADDRESS_TITLE, APP_STEPS, CONNECTED_HEADS, CONNECTED_TITLE, COPIED_WORDS, COPY_WORDS, DISCONNECT_FAILED_WORDS, DISCONNECT_NOTE,
  DISCONNECT_WORDS, LIST_FAILED_WORDS, NONE_CONNECTED_WORDS, NO_ADDRESS_WORDS, OFF_WORDS, PERMISSIONS_ROUTE, RULES_AFTER, RULES_BEFORE,
  RULES_PATH, RULES_TITLE, addressLine, dayWords, lastUsedWords, type ConnectedApp,
} from "../../lib/connectYourAi";
import type { ConnectAiSwitch, ConnectedAiApi } from "../../hooks/useConnectYourAi";

const CARD = "flex min-w-0 flex-col gap-2 rounded-lg border border-slate-200 bg-white p-3.5";
const BTN = "rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50";

export interface ConnectYourAiViewProps {
  sw: ConnectAiSwitch;
  api: ConnectedAiApi;
  platformName: string;
  /** The clipboard (a test hands its own). */
  copy?: (text: string) => Promise<void>;
  now?: Date;
}

export function ConnectYourAiView({ sw, api, platformName, copy, now }: ConnectYourAiViewProps) {
  const [rows, setRows] = useState<ConnectedApp[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    try { setRows(await api.list()); setFailed(false); } catch { setRows([]); setFailed(true); }
  }, [api]);
  useEffect(() => {
    if (sw.enabled !== true || !api.ready) return;
    void load();
  }, [sw.enabled, api.ready, load]);

  if (sw.enabled === null) return <p className="text-sm text-slate-500" role="status">Loading...</p>;
  if (sw.enabled === false) return <p className={`rounded px-3 py-2 text-sm ring-1 ${TONE.warn.box} ${TONE.warn.ring}`} role="status" data-connect-ai-off>{OFF_WORDS}</p>;

  const doCopy = async () => {
    if (!sw.connectorUrl) return;
    try {
      await (copy || ((t: string) => navigator.clipboard.writeText(t)))(sw.connectorUrl);
      setCopied(true);
    } catch { setCopied(false); }
  };
  const disconnect = async (id: string) => {
    setBusy(id);
    setNotice(null);
    try {
      await api.disconnect(id);
      await load();
    } catch {
      setNotice(DISCONNECT_FAILED_WORDS);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-3" data-connect-ai data-tour="connect-ai">
      <section className={CARD} data-connect-ai-address data-tour="connect-ai-address">
        <h3 className="text-sm font-bold text-slate-900">{ADDRESS_TITLE}</h3>
        {sw.connectorUrl ? (
          <div className="flex flex-wrap items-center gap-2">
            <code className="break-all text-[13px] text-slate-900" data-connect-ai-url>{sw.connectorUrl}</code>
            <button type="button" className={BTN} onClick={() => void doCopy()} data-connect-ai-copy>{copied ? COPIED_WORDS : COPY_WORDS}</button>
          </div>
        ) : (
          <p className="text-xs text-amber-800" role="status" data-connect-ai-no-url>{NO_ADDRESS_WORDS}</p>
        )}
        <p className="text-xs text-slate-600">{addressLine(platformName)}</p>
      </section>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3" data-connect-ai-apps data-tour="connect-ai-apps">
        {APP_STEPS.map((a) => (
          <section key={a.app} className={CARD} data-connect-ai-app={a.app}>
            <h3 className="text-sm font-bold text-slate-900">{a.app}</h3>
            <ol className="list-decimal pl-4 text-xs text-slate-600">
              {a.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </section>
        ))}
      </div>

      <section className={CARD} data-connect-ai-connected data-tour="connect-ai-connected">
        <h3 className="text-sm font-bold text-slate-900">{CONNECTED_TITLE}</h3>
        {failed && <p className="text-xs text-rose-700" role="alert">{LIST_FAILED_WORDS}</p>}
        {notice && <p className="text-xs text-rose-700" role="alert" data-connect-ai-notice>{notice}</p>}
        {rows === null ? (
          <p className="text-xs text-slate-500" role="status">Loading...</p>
        ) : rows.length === 0 && !failed ? (
          <p className="text-xs text-slate-600" data-connect-ai-none>{NONE_CONNECTED_WORDS}</p>
        ) : rows.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-[12.5px]">
              <thead>
                <tr className="text-left text-[11px] font-semibold text-slate-500">
                  {CONNECTED_HEADS.map((h) => <th key={h} scope="col" className="border-b border-slate-200 py-1.5 pr-3">{h}</th>)}
                  <th scope="col" className="border-b border-slate-200 py-1.5"><span className="sr-only">{DISCONNECT_WORDS}</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100" data-connect-ai-row={r.id}>
                    <td className="py-1.5 pr-3 font-semibold text-slate-900">{r.app}</td>
                    <td className="py-1.5 pr-3 text-slate-700">{r.person}</td>
                    <td className="py-1.5 pr-3 text-slate-700" data-connect-ai-can>{r.can}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap text-slate-700">{dayWords(r.connectedAt)}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap text-slate-700">{lastUsedWords(r.lastUsedAt, now)}</td>
                    <td className="py-1.5 text-right">
                      <button type="button" className={`${BTN} text-rose-700`} disabled={busy !== null} onClick={() => void disconnect(r.id)} data-connect-ai-disconnect={r.id} aria-label={`${DISCONNECT_WORDS} ${r.app} (${r.person})`}>
                        {busy === r.id ? "Disconnecting..." : DISCONNECT_WORDS}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <p className="text-[11.5px] text-slate-500">{DISCONNECT_NOTE}</p>
      </section>

      <section className={CARD} data-connect-ai-rules data-tour="connect-ai-rules">
        <h3 className="text-sm font-bold text-slate-900">{RULES_TITLE}</h3>
        <p className="text-xs text-slate-600">
          {RULES_BEFORE}<Link to={PERMISSIONS_ROUTE} className="font-bold text-slate-900 underline" data-connect-ai-rules-link>{RULES_PATH}</Link>{RULES_AFTER}
        </p>
      </section>
    </div>
  );
}
