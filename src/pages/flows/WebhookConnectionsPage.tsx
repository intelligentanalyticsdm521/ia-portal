// WebhookConnectionsPage - Integrations -> Webhook connections.
//
// Scope 0.1 (Brandon, 13 Oct 2026): "Webhooks may need to behave a bit
// different since a lot of those are third party items... I created this
// webhook then I pulled it into a journey." A connection is made once, here,
// and then used in any flow:
//   Incoming  our web address + a secret another system calls (platform-api
//             /me/flows/connections). "Use in a flow" makes a paused workflow
//             that starts when the address receives a call (the Custom
//             connector's start) and opens it in the builder.
//   Outgoing  their web address, which a flow calls with the "Call a webhook"
//             step, signed with a secret (LUMEN webhook subscriptions; a row
//             saved here has no SPARK events, so only flows call it). "Use in a
//             flow" makes a paused workflow whose one step calls it. LUMEN's
//             DELETE only switches a subscription off, so an outgoing row has
//             Switch off / on and no Delete that would leave it listed anyway.
// Both need the platform's Custom flow steps (flow_custom_steps, a Business
// plan on any product): the page wall says so when the plan does not include
// it, and every server refusal is said beside the control that asked.
//
// This page is for any business on a Business plan, OLIVER-only included
// (phase-2 fix round: an OLIVER-only business had no page to make a
// connection). SPARK's own event webhooks stay on SPARK -> Webhooks.
import { useCallback, useEffect, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Check, Copy, KeyRound, Plus, Power, Trash2, Workflow } from "lucide-react";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { ConfirmDialog, type ConfirmAsk } from "../../components/ConfirmDialog";
import { FlowBuilderModal } from "../../components/flows/FlowBuilderModal";
import { useFlowsApi } from "../../hooks/useFlows";
import { useSparkApi } from "../../hooks/useSparkApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { findWebhookStart, findWebhookStep, stepLock, webhookFlowDefinition, webhookStartDefinition } from "../../lib/flowDefinition";
import {
  addressProblem, lastCallWords, normalizeOutbound, outboundUseWords,
  type InboundConnection, type OutboundConnection,
} from "../../lib/webhookConnections";
import { TONE } from "../../config/productTheme";
import { PageHeader } from "../../components/oliver/ui/PageHeader";
import { AUTOMATIONS_EYEBROW } from "../argus/automationsHeader";

/** The tag a flow made here carries: no product owns it, ARGUS -> Workflows lists it. */
export const CONNECTION_FLOW_TAGS = ["custom"];
const OUTBOUND = "/api/v1/webhook-subscriptions";

type Words = { ok: boolean; text: string } | null;

function CopyButton({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" title={`Copy ${label}`} aria-label={`Copy ${label}`} className="spark-btn spark-btn-icon"
      onClick={() => {
        try { void navigator.clipboard?.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* the address stays on screen to copy by hand */ }
      }}>
      {done ? <Check className={`h-3.5 w-3.5 ${TONE.ok.icon}`} /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

/** The secret, shown once right after a connection is made. */
function SecretOnce({ name, secret, how, onDone }: { name: string; secret: string; how: string; onDone: () => void }) {
  return (
    <div role="status" className={`mb-3 rounded border p-3 text-xs ${TONE.warn.box} ${TONE.warn.border}`} data-connection-secret>
      <div className="font-semibold">The secret for {name}. Copy it now: it is not shown again.</div>
      <div className="mt-1 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded bg-white px-2 py-1 font-mono text-[11px] text-slate-800">{secret}</code>
        <CopyButton value={secret} label="the secret" />
      </div>
      <p className="mt-1">{how}</p>
      <button type="button" onClick={onDone} className="mt-2 font-semibold underline">I saved it</button>
    </div>
  );
}

export function WebhookConnectionsPage() {
  const flows = useFlowsApi();
  const spark = useSparkApi();
  const [inbound, setInbound] = useState<InboundConnection[]>([]);
  const [outbound, setOutbound] = useState<OutboundConnection[]>([]);
  const [inError, setInError] = useState<string | null>(null);
  const [outError, setOutError] = useState<string | null>(null);
  const [loadingIn, setLoadingIn] = useState(true);
  const [loadingOut, setLoadingOut] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [rowWords, setRowWords] = useState<Record<string, Words>>({});
  const [ask, setAsk] = useState<ConfirmAsk | null>(null);
  const [openFlowId, setOpenFlowId] = useState<string | null>(null);
  // New incoming / outgoing
  const [newIn, setNewIn] = useState<string | null>(null);
  const [newOut, setNewOut] = useState<{ name: string; url: string } | null>(null);
  const [formWords, setFormWords] = useState<{ in: string | null; out: string | null }>({ in: null, out: null });
  const [secret, setSecret] = useState<{ name: string; secret: string; how: string } | null>(null);

  const loadIn = useCallback(async () => {
    if (!flows.ready) return;
    setLoadingIn(true); setInError(null);
    try { setInbound(await flows.connections()); }
    catch (err) { setInError(`Your incoming connections could not be loaded. ${apiErrorMessage(err)}`); }
    finally { setLoadingIn(false); }
  }, [flows]);
  const loadOut = useCallback(async () => {
    if (!spark.ready) return;
    setLoadingOut(true); setOutError(null);
    try { setOutbound(normalizeOutbound(await spark.get<unknown>(OUTBOUND))); }
    catch (err) { setOutError(`Your outgoing connections could not be loaded. ${apiErrorMessage(err)}`); }
    finally { setLoadingOut(false); }
  }, [spark]);
  useEffect(() => { void loadIn(); }, [loadIn]);
  useEffect(() => { void loadOut(); }, [loadOut]);

  const say = (key: string, w: Words) => setRowWords((m) => ({ ...m, [key]: w }));

  async function createIn() {
    const name = (newIn || "").trim();
    if (!name) { setFormWords((f) => ({ ...f, in: "Give the connection a name, like the system that will call it." })); return; }
    setBusy("new-in"); setFormWords((f) => ({ ...f, in: null }));
    try {
      const r = await flows.createConnection({ name });
      setNewIn(null);
      if (r.secret) setSecret({ name, secret: r.secret, how: "The other system sends it with each call so we know the call is theirs." });
      await loadIn();
    } catch (err) { setFormWords((f) => ({ ...f, in: `It was not made. ${apiErrorMessage(err)}` })); }
    finally { setBusy(null); }
  }

  async function createOut() {
    const name = (newOut?.name || "").trim();
    const url = (newOut?.url || "").trim();
    const problem = !name ? "Give the connection a name." : addressProblem(url);
    if (problem) { setFormWords((f) => ({ ...f, out: problem })); return; }
    setBusy("new-out"); setFormWords((f) => ({ ...f, out: null }));
    try {
      const r = await spark.post<{ data?: { signing_secret?: string } }>(OUTBOUND, { name, target_url: url, events: [] });
      setNewOut(null);
      const s = r?.data?.signing_secret;
      if (s) setSecret({ name, secret: s, how: "Every call we make carries a signature made with it, so the other system can check the call is ours." });
      await loadOut();
    } catch (err) { setFormWords((f) => ({ ...f, out: `It was not made. ${apiErrorMessage(err)}` })); }
    finally { setBusy(null); }
  }

  async function switchIn(c: InboundConnection) {
    const key = `in:${c.id}`;
    setBusy(key); say(key, null);
    try {
      await flows.updateConnection(c.id, { is_active: !c.is_active });
      say(key, { ok: true, text: c.is_active ? "Switched off. Calls to this address are turned away." : "Switched on. Calls to this address start its flows again." });
      await loadIn();
    } catch (err) { say(key, { ok: false, text: `That did not work. ${apiErrorMessage(err)}` }); }
    finally { setBusy(null); }
  }

  async function switchOut(c: OutboundConnection) {
    const key = `out:${c.id}`;
    setBusy(key); say(key, null);
    try {
      await spark.patch(`${OUTBOUND}/${c.id}`, { is_active: !c.is_active });
      say(key, { ok: true, text: c.is_active ? "Switched off. Flows skip the call until it is back on." : "Switched on. Flows call it again." });
      await loadOut();
    } catch (err) { say(key, { ok: false, text: `That did not work. ${apiErrorMessage(err)}` }); }
    finally { setBusy(null); }
  }

  async function newSecretIn(c: InboundConnection) {
    const key = `in:${c.id}`;
    setBusy(key); say(key, null);
    try {
      const r = await flows.rotateConnectionSecret(c.id);
      if (r.secret) setSecret({ name: c.name, secret: r.secret, how: "Give it to the other system now: calls with the old secret are turned away from this moment." });
      await loadIn();
    } catch (err) { say(key, { ok: false, text: `No new secret was made. ${apiErrorMessage(err)}` }); }
    finally { setBusy(null); }
  }

  async function removeIn(c: InboundConnection) {
    const key = `in:${c.id}`;
    setBusy(key); say(key, null);
    try { await flows.deleteConnection(c.id); await loadIn(); }
    catch (err) { say(key, { ok: false, text: `It was not deleted. ${apiErrorMessage(err)}` }); }
    finally { setBusy(null); }
  }

  /** Use in a flow: a paused workflow that starts on this address, or calls it, open in the builder. */
  async function useInFlow(kind: "in" | "out", c: InboundConnection | OutboundConnection) {
    const key = `${kind}:${c.id}`;
    setBusy(key); say(key, null);
    try {
      const catalog = await flows.catalog();
      const step = kind === "in" ? findWebhookStart(catalog) : findWebhookStep(catalog);
      if (!step) {
        say(key, { ok: false, text: kind === "in"
          ? "The start \"A web address receives a call\" is not in your list of steps yet, so no flow can start on this address."
          : "The Call a webhook step is not in your list of steps yet, so no flow can call this address." });
        return;
      }
      const lock = stepLock(step);
      if (lock.locked) { say(key, { ok: false, text: `Using it in a flow ${lock.words?.replace(/^Needs/, "needs")}.` }); return; }
      const definition = kind === "in"
        ? webhookStartDefinition(step, { id: String(c.id), key: (c as InboundConnection).key })
        : webhookFlowDefinition(step, (c as OutboundConnection).id);
      const name = kind === "in" ? `When ${c.name} calls` : `Send to ${c.name}`;
      const f = await flows.create({ name, tags: CONNECTION_FLOW_TAGS, definition });
      if (!f.flow_id) { say(key, { ok: false, text: "The workflow was not made: the server sent nothing back. Try again." }); return; }
      setOpenFlowId(f.flow_id);
    } catch (err) { say(key, { ok: false, text: `The workflow was not made. ${apiErrorMessage(err)}` }); }
    finally { setBusy(null); }
  }

  function RowWords({ k }: { k: string }) {
    const w = rowWords[k];
    if (!w) return null;
    return <div role={w.ok ? "status" : "alert"} className={`mt-1 rounded px-2 py-1 text-xs ${w.ok ? TONE.ok.box : TONE.bad.box}`}>{w.text}</div>;
  }

  return (
    <OliverPageWrapper title="Webhook connections" subtitle="A web address in or out, made once here and used in any workflow." loading={false} error={null}>
      {/* D-PBP-S6-WEBHOOKCONN (29 Nov 2026): the page had no title (OliverPageWrapper draws its title only on a plan wall). */}
      <PageHeader title="Webhook connections" subtitle="A web address in or out, made once here and used in any workflow." eyebrow={AUTOMATIONS_EYEBROW} />
      {secret && <SecretOnce name={secret.name} secret={secret.secret} how={secret.how} onDone={() => setSecret(null)} />}

      {/* Incoming */}
      <section className="mb-6" data-connections="in">
        <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><ArrowDownToLine className="h-4 w-4" /> Incoming</h2>
            <p className="text-xs text-slate-600">Another system calls your address. A workflow that starts with &quot;A web address receives a call&quot; runs for each call.</p>
          </div>
          <button type="button" className="spark-btn spark-btn-accent spark-btn-sm" onClick={() => { setNewIn(""); setFormWords((f) => ({ ...f, in: null })); }} data-connections-new="in">
            <Plus className="h-3.5 w-3.5" /> New incoming connection
          </button>
        </div>
        {newIn !== null && (
          <div className="mb-3 rounded border border-slate-200 bg-slate-50 p-3">
            <label className="block text-xs"><span className="spark-field-label">Name</span>
              <input autoFocus data-connections-name="in" className="spark-field-input w-full max-w-sm" value={newIn} placeholder="Typeform sign-ups" onChange={(e) => setNewIn(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void createIn(); } }} />
            </label>
            <div className="mt-2 flex gap-2">
              <button type="button" data-connections-make="in" className="spark-btn spark-btn-accent spark-btn-sm" disabled={busy === "new-in"} onClick={() => void createIn()}>{busy === "new-in" ? "Making it..." : "Make the address"}</button>
              <button type="button" data-connections-cancel="in" className="text-xs text-slate-600 underline" onClick={() => setNewIn(null)}>Cancel</button>
            </div>
            {formWords.in && <div role="alert" className={`mt-2 text-xs ${TONE.bad.text}`}>{formWords.in}</div>}
          </div>
        )}
        {inError && <div role="alert" className={`mb-2 rounded px-3 py-2 text-xs ${TONE.bad.box}`}>{inError} <button type="button" className="font-semibold underline" onClick={() => void loadIn()}>Try again</button></div>}
        {loadingIn ? <div className="rounded border border-slate-200 p-4 text-center text-sm text-slate-500">Loading...</div>
          : inbound.length === 0 && !inError ? <div className="rounded border border-slate-200 p-4 text-center text-sm text-slate-500">No incoming connections yet.</div>
          : (
            <div className="overflow-hidden rounded border border-slate-200 bg-white">
              {inbound.map((c) => {
                const k = `in:${c.id}`;
                return (
                  <div key={c.id} className="border-b border-slate-100 p-3 last:border-b-0" data-connection-in={c.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{c.name}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${c.is_active ? TONE.ok.pill : TONE.warn.pill}`}>{c.is_active ? "On" : "Off"}</span>
                      <span className="text-[11px] text-slate-500">{lastCallWords(c.last_received_at)}{c.received_count != null ? `, ${c.received_count} so far` : ""}</span>
                      {c.secret_hint && <span className="text-[11px] text-slate-500">· secret ends in {c.secret_hint}</span>}
                    </div>
                    {c.url && (
                      <div className="mt-1 flex items-center gap-2">
                        <code className="min-w-0 flex-1 truncate rounded bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-700 ring-1 ring-slate-200">{c.url}</code>
                        <CopyButton value={c.url} label="the address" />
                      </div>
                    )}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={busy === k} onClick={() => void useInFlow("in", c)} data-connection-use={k}><Workflow className="h-3.5 w-3.5" /> Use in a flow</button>
                      <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={busy === k} onClick={() => void switchIn(c)}><Power className="h-3.5 w-3.5" /> {c.is_active ? "Switch off" : "Switch on"}</button>
                      <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={busy === k}
                        onClick={() => setAsk({ title: `A new secret for ${c.name}?`, body: "The old secret stops working at once, so the other system must get the new one.", confirmLabel: "Make a new secret", cancelLabel: "Keep the old one", onConfirm: () => void newSecretIn(c) })}>
                        <KeyRound className="h-3.5 w-3.5" /> New secret
                      </button>
                      <button type="button" className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs font-semibold ${TONE.bad.strongBorder} ${TONE.bad.text} ${TONE.bad.hover}`} disabled={busy === k}
                        onClick={() => setAsk({ title: `Delete ${c.name}?`, body: "Calls to its address are turned away, and the workflows that start on it stop starting.", confirmLabel: "Yes, delete it", cancelLabel: "Keep it", onConfirm: () => void removeIn(c) })}>
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                    <RowWords k={k} />
                  </div>
                );
              })}
            </div>
          )}
      </section>

      {/* Outgoing */}
      <section data-connections="out">
        <div className="mb-2 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900"><ArrowUpFromLine className="h-4 w-4" /> Outgoing</h2>
            <p className="text-xs text-slate-600">Their web address. A workflow calls it with the step &quot;Call a webhook&quot;, signed so they know it is you.</p>
          </div>
          <button type="button" className="spark-btn spark-btn-accent spark-btn-sm" onClick={() => { setNewOut({ name: "", url: "" }); setFormWords((f) => ({ ...f, out: null })); }} data-connections-new="out">
            <Plus className="h-3.5 w-3.5" /> New outgoing connection
          </button>
        </div>
        {newOut && (
          <div className="mb-3 space-y-2 rounded border border-slate-200 bg-slate-50 p-3">
            <label className="block text-xs"><span className="spark-field-label">Name</span>
              <input autoFocus className="spark-field-input w-full max-w-sm" value={newOut.name} placeholder="Our booking tool" onChange={(e) => setNewOut({ ...newOut, name: e.target.value })} />
            </label>
            <label className="block text-xs"><span className="spark-field-label">Their web address</span>
              <input className="spark-field-input w-full" inputMode="url" value={newOut.url} placeholder="https://" onChange={(e) => setNewOut({ ...newOut, url: e.target.value })}
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void createOut(); } }} />
            </label>
            <div className="flex gap-2">
              <button type="button" className="spark-btn spark-btn-accent spark-btn-sm" disabled={busy === "new-out"} onClick={() => void createOut()}>{busy === "new-out" ? "Saving..." : "Save the address"}</button>
              <button type="button" className="text-xs text-slate-600 underline" onClick={() => setNewOut(null)}>Cancel</button>
            </div>
            {formWords.out && <div role="alert" className={`text-xs ${TONE.bad.text}`}>{formWords.out}</div>}
          </div>
        )}
        {outError && <div role="alert" className={`mb-2 rounded px-3 py-2 text-xs ${TONE.bad.box}`}>{outError} <button type="button" className="font-semibold underline" onClick={() => void loadOut()}>Try again</button></div>}
        {loadingOut ? <div className="rounded border border-slate-200 p-4 text-center text-sm text-slate-500">Loading...</div>
          : outbound.length === 0 && !outError ? <div className="rounded border border-slate-200 p-4 text-center text-sm text-slate-500">No outgoing connections yet.</div>
          : (
            <div className="overflow-hidden rounded border border-slate-200 bg-white">
              {outbound.map((c) => {
                const k = `out:${c.id}`;
                return (
                  <div key={c.id} className="border-b border-slate-100 p-3 last:border-b-0" data-connection-out={c.id}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{c.name}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${c.is_active ? TONE.ok.pill : TONE.warn.pill}`}>{c.is_active ? "On" : "Off"}</span>
                      <span className="text-[11px] text-slate-500">{lastCallWords(c.last_fire_at, c.last_status)}</span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[11px] text-slate-600">{c.target_url}</div>
                    <div className="text-[11px] text-slate-500">{outboundUseWords(c)}</div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={busy === k || !c.is_active} onClick={() => void useInFlow("out", c)} data-connection-use={k}><Workflow className="h-3.5 w-3.5" /> Use in a flow</button>
                      <button type="button" className="spark-btn spark-btn-secondary spark-btn-sm" disabled={busy === k} onClick={() => void switchOut(c)}><Power className="h-3.5 w-3.5" /> {c.is_active ? "Switch off" : "Switch on"}</button>
                    </div>
                    <RowWords k={k} />
                  </div>
                );
              })}
            </div>
          )}
      </section>

      <ConfirmDialog ask={ask} product="argus" onClose={() => setAsk(null)} />
      <FlowBuilderModal open={!!openFlowId} flowId={openFlowId} eyebrow="Integrations · Workflow" product="argus" noun="workflow" onClose={() => setOpenFlowId(null)} />
    </OliverPageWrapper>
  );
}

export default WebhookConnectionsPage;
