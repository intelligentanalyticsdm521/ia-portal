/**
 * components/proposalFlow/ProposalReview.tsx — "Preview as <customer>"
 * (proposal flow, approved 17 Nov 2026; mockup screens 7 and 8).
 *
 * The everyday screen after Fill the proposal: the proposal AS THE CUSTOMER
 * WILL SEE IT, with real names, addresses, measurements, prices and totals, a
 * What's wrong card (or "Ready to send"), the Numbers, and Send. Document
 * Studio is not opened.
 *
 * ── IT CANNOT DIFFER FROM WHAT IS SENT ────────────────────────────────────
 * The page is drawn by the ONE renderer in view mode from the render context
 * the SERVER built (GET /proposal-flow/proposals/:id/check hands back the same
 * context the customer's own page and the PDF are drawn with).
 *
 * ── IT REFILLS ITSELF ─────────────────────────────────────────────────────
 * Nothing about the customer is stored on the proposal. "Fix it on the
 * customer record" opens the record over this screen; saving it reads the
 * check again and the SAME proposal now says the real business name, the
 * Placeholder tag goes and Send turns on. Whether Send is on is the server's
 * answer (lib/proposalFlow/whatsWrong.ts sendIsOn), and the server refuses a
 * send it would not allow whatever this screen shows.
 *
 * ── SLICE 2 (mockup screens 7, 10, 11) ────────────────────────────────────
 * "Preview as" is a customer picker: another customer, and the same draft
 * refills from their record and the locations ticked for them. More holds
 * Change locations, Save as template, Download PDF (marked Draft), Update
 * information and Open in Document Studio. Save draft and Send ask "You
 * updated the template ...: Save template updates | Save for this customer
 * only" when an edit made in Document Studio changed something the template
 * owns (the server compares part against part). Update information shows what
 * changed since the proposal was made and saves it as a NEW draft.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { deserialise, type BuilderDocument } from "../../builder/model";
import { DOCUMENT_CSS, makeContext, renderDocument } from "../../builder/render";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { useOliverApi } from "../../hooks/useOliverApi";
import { openModal } from "../../lib/modalOpen";
import { MeasurePropertyDialog } from "../propertyMeasure/MeasurePropertyDialog";
import {
  customerFormRefusal, customerPatch, customerReason, orderedProblems, outlinedBoxes, plainFieldHelp, sendIsOn, sendLine, usd, WRONG_INTRO, wrongHeading,
  type CheckAnswer, type CheckProblem,
} from "../../lib/proposalFlow/whatsWrong";
import { moreMenu, pdfFileName, saveChoiceNeeded, templateUpdatedLine, type TemplateEdit } from "../../lib/proposalFlow/reviewModel";
import type { StartCustomer } from "../../lib/proposalFlow/startModel";
import { CustomerPicker, LocationsDialog, SaveAsTemplateDialog, SaveChoiceDialog, UpdateInformation } from "./ReviewDialogs";
import { templateNeedsMaps } from "../../lib/proposalFlow/mapsModel";

interface NumberLine {
  widget_id: string; name: string; quantity: number; unit_price: number; cadence: string | null;
  minimum: number | null; minimum_applies: boolean; amount: number; basis: string; unit_label: string; unmeasured: string | null;
}
interface NumberRow { location_id: string | null; name: string; per_storm: number; once_a_season: number; lines: NumberLine[] }
interface Check extends CheckAnswer {
  proposal_id: string; title?: string; template_name?: string | null; location_count?: number;
  customer: (NonNullable<CheckAnswer["customer"]> & {
    contact_id: string; type: "individual" | "business"; first_name: string; last_name: string; company_name: string; phone: string;
  }) | null;
  document: unknown; render_context: any;
  numbers: { locations: NumberRow[]; per_storm: number; once_a_season: number };
  proposal_number?: string | null;
  template_edit?: TemplateEdit | null;
  template_updated?: { on: string; template_name: string } | null;
}

export interface ProposalReviewProps {
  proposalId: string;
  /** Leave the screen. `message` is what the list says ("Saved PROP-00012 as a draft."). */
  onClose: (message?: string) => void;
  /** More > Open in Document Studio (one-off design). */
  onOpenStudio: (proposalId: string) => void;
  /** Update information made a new draft: open the review screen on it. */
  onOpenProposal?: (proposalId: string, message: string) => void;
  /** Open with Update information already showing (the list row's Update information). */
  startWith?: "refresh" | null;
}

const C = {
  ink: "#0B1C24", muted: "#5A7A8A", line: "#E2E8F0", line2: "#CBD5E1", oliver: "#1A7DB5", canvas: "#E6ECF1",
  ok: "#15803D", okBg: "#E9F7EF", warn: "#92400E", warnBg: "#FEF3C7", bad: "#991B1B", badBg: "#FEE2E2", badLine: "#FECACA",
};
const tb: React.CSSProperties = { border: "1px solid rgba(255,255,255,.3)", background: "transparent", color: "#fff", borderRadius: 5, padding: "5px 11px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" };
const btn: React.CSSProperties = { border: `1px solid ${C.line2}`, background: "#fff", borderRadius: 6, padding: "6px 11px", fontWeight: 600, fontSize: 12.5, cursor: "pointer", color: C.ink };
const inp: React.CSSProperties = { border: `1px solid ${C.line2}`, borderRadius: 6, padding: "6px 8px", fontSize: 13, color: C.ink, background: "#fff", minWidth: 0 };
const boxStyle: React.CSSProperties = { border: `1px solid ${C.line}`, borderRadius: 10, padding: "10px 12px" };
const data = (r: any) => r?.data ?? r;

export function ProposalReview({ proposalId, onClose, onOpenStudio, onOpenProposal, startWith = null }: ProposalReviewProps) {
  const api = useOliverApi();
  const [check, setCheck] = useState<Check | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [say, setSay] = useState("");
  const [busy, setBusy] = useState("");
  const [fixing, setFixing] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [openLoc, setOpenLoc] = useState<string | null>(null);
  const [measuring, setMeasuring] = useState<{ address: string; contactId: string } | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const focusLine = useRef<string | null>(null);
  /* Slice 2 */
  const [picking, setPicking] = useState(false);
  const [locationsFor, setLocationsFor] = useState<{ customer: StartCustomer | null; title: string } | null>(null);
  const [asTemplate, setAsTemplate] = useState(false);
  const [choiceFor, setChoiceFor] = useState<null | "save" | "send">(null);
  const [refreshing, setRefreshing] = useState(startWith === "refresh");

  const load = useCallback(async () => {
    try {
      const r = data(await api.get<any>(`/proposal-flow/proposals/${proposalId}/check`)) as Check;
      setCheck(r); setLoadErr("");
      return r;
    } catch (e) {
      setLoadErr(`This proposal did not open: ${apiErrorMessage(e)}`);
      return null;
    }
  }, [api, proposalId]);
  useEffect(() => { void load(); }, [load]);
  // The review owns the screen: the floating Ask IDA button steps aside (it sat over the Numbers panel).
  useEffect(() => openModal(), []);

  const doc: BuilderDocument | null = useMemo(() => (check?.document ? deserialise(check.document) : null), [check?.document]);
  const html = useMemo(() => {
    if (!doc || !check) return "";
    const rc = check.render_context || {};
    return renderDocument(doc, makeContext(doc, {
      mode: "view", merge: rc.merge || {}, accent: rc.accent, headingFont: rc.headingFont, bodyFont: rc.bodyFont,
      currency: rc.currency || "USD", business: rc.business || { name: "" }, locations: rc.locations || {}, totals: rc.totals,
    }));
  }, [doc, check]);

  /** Run one change, say what happened, and read the proposal again (it refills in place). */
  async function act(label: string, fn: () => Promise<string | void>) {
    setBusy(label); setSay("");
    try {
      const said = await fn();
      await load();
      if (said) setSay(said);
    } catch (e) {
      setSay(`That did not work: ${apiErrorMessage(e)}`);
    } finally { setBusy(""); }
  }

  const canSend = sendIsOn(check);
  const problems = orderedProblems(check);
  const customer = check?.customer || null;

  /** Save draft and Send ask first when an edit changed something the template owns (scope 8.2). */
  function guarded(action: "save" | "send") {
    if (!check) return;
    if (saveChoiceNeeded(check)) { setMoreOpen(false); setChoiceFor(action); return; }
    if (action === "send") void send(); else saveDraft();
  }
  function saveDraft() {
    onClose(`Saved${check?.title ? ` “${check.title}”` : ""} as a draft.`);
  }

  async function downloadPdf() {
    setMoreOpen(false);
    await act("Making the PDF…", async () => {
      await api.download(`/proposals/${proposalId}/pdf`, pdfFileName(check?.proposal_number, check?.status));
      return `The PDF was saved by your browser as ${pdfFileName(check?.proposal_number, check?.status)}.`;
    });
  }

  /** A customer picked on Preview as: their locations first when they have several, then the same draft refills. */
  async function previewAs(c: StartCustomer) {
    setPicking(false);
    if (c.type === "business" && c.location_count >= 2) { setLocationsFor({ customer: c, title: `Preview as ${c.name}` }); return; }
    await act("Refilling…", async () => {
      await api.post<any>(`/proposal-flow/proposals/${proposalId}/locations`, { contact_id: c.contact_id });
      return `This draft is now for ${c.name}. It refilled from their record and location.`;
    });
  }

  async function send() {
    if (!canSend) return;
    setBusy("Sending…"); setSay("");
    try {
      const r = data(await api.post<any>(`/proposals/${proposalId}/send`));
      const to = r.emailed_to;
      onClose(to ? `Sent to ${to}. Their link is ${r.url}` : `Marked sent. The customer's link is ${r.url}`);
    } catch (e) {
      // The server's own refusal (a placeholder customer, a manager's approval) is said as it was written.
      setSay(`Not sent: ${apiErrorMessage(e)}`);
      await load();
      setBusy("");
    }
  }

  function measureFor(p: CheckProblem) {
    const loc = check?.render_context?.locations?.[String(p.location_id || "")];
    if (!loc || !customer) { setSay("That location's address is not on file, so type the size instead."); return; }
    const line1 = loc.address_line1 ?? loc.address_line_1;
    const address = [line1, loc.city, loc.state, loc.postal_code].filter((x: unknown) => String(x ?? "").trim()).join(", ");
    setMeasuring({ address, contactId: customer.contact_id });
  }

  function typeSizeFor(p: CheckProblem) {
    const row = check?.numbers.locations.find((r) => r.location_id === p.location_id);
    const line = row?.lines.find((l) => l.unmeasured === p.what) || row?.lines.find((l) => l.unmeasured);
    if (!row || !line) return;
    focusLine.current = line.widget_id;
    setOpenLoc(row.location_id || "");
  }
  useEffect(() => {
    if (!focusLine.current) return;
    const el = document.querySelector<HTMLInputElement>(`[data-line-qty="${focusLine.current}"]`);
    if (el) { el.focus(); el.select(); focusLine.current = null; }
  }, [openLoc, check]);

  if (loadErr && !check) {
    return (
      <div role="alert" style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,31,42,.45)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ background: "#fff", borderRadius: 10, padding: 20, maxWidth: 460, fontSize: 14 }}>
          <div style={{ marginBottom: 12 }}>{loadErr}</div>
          <button type="button" style={btn} onClick={() => onClose()}>Close</button>
        </div>
      </div>
    );
  }

  return (
    <div data-proposal-review={proposalId} role="dialog" aria-modal="true" aria-label="Proposal preview"
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "#F3F6F9", display: "flex", flexDirection: "column", color: C.ink, fontSize: 14 }}>
      <style>{DOCUMENT_CSS}</style>
      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <div style={{ background: "linear-gradient(to right,#0B1C24,#1a3540)", color: "#fff", padding: "9px 14px", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: 13 }}>
        <button type="button" style={tb} data-review-back onClick={() => onClose()} title="Back to Quotes & Proposals. The draft is kept.">← Back</button>
        <span style={{ fontWeight: 700 }}>Preview as</span>
        <span style={{ position: "relative" }}>
          <button type="button" data-tour="proposal-review-customer" data-review-customer aria-expanded={picking}
            disabled={!check || check.status !== "draft" || !!busy}
            title={check && check.status !== "draft" ? "A proposal already sent keeps its customer. Use Update information to make a copy for another." : "Pick another customer: this draft refills from their record and locations"}
            onClick={() => setPicking((v) => !v)}
            style={{ ...tb, fontWeight: 700, padding: "4px 10px" }}>
            {customer?.name || "No customer yet"}{check?.status === "draft" ? " ▾" : ""}
          </button>
          {picking && (
            <CustomerPicker api={api} current={customer?.contact_id || null} onClose={() => setPicking(false)} onPick={(c) => void previewAs(c)} />
          )}
        </span>
        {customer?.placeholder && <span data-review-placeholder style={{ background: C.warnBg, color: C.warn, borderRadius: 999, padding: "1px 9px", fontSize: 11.5, fontWeight: 700 }}>Placeholder</span>}
        <span style={{ fontSize: 12 }}>
          {[check?.template_name, check?.location_count ? `${check.location_count} location${check.location_count === 1 ? "" : "s"}` : ""].filter(Boolean).join(" · ")}
        </span>
        <span style={{ flex: 1 }} />
        <span style={{ position: "relative" }}>
          <button type="button" style={tb} data-tour="proposal-review-more" data-review-more aria-expanded={moreOpen} onClick={() => setMoreOpen((v) => !v)}>More ▾</button>
          {moreOpen && (
            <div role="menu" style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", background: "#fff", color: C.ink, border: `1px solid ${C.line2}`, borderRadius: 8, boxShadow: "0 10px 30px rgba(0,0,0,.18)", minWidth: 270, zIndex: 5, padding: 6, display: "grid", gap: 2 }}>
              {moreMenu(check?.status).map((m) => (
                <button key={m.key} type="button" role="menuitem" data-tour={m.tour} data-review-menu={m.key} disabled={!check || !!busy}
                  {...(m.key === "studio" ? { "data-review-studio": true } : {})}
                  style={{ ...btn, border: 0, textAlign: "left" }}
                  onClick={() => {
                    setMoreOpen(false);
                    if (m.key === "studio") onOpenStudio(proposalId);
                    else if (m.key === "locations" && customer) setLocationsFor({ customer: null, title: "Change locations" });
                    else if (m.key === "template") setAsTemplate(true);
                    else if (m.key === "pdf") void downloadPdf();
                    else if (m.key === "refresh") setRefreshing(true);
                  }}>{m.label}</button>
              ))}
            </div>
          )}
        </span>
        {(!check || check.status === "draft") ? (
          <>
            {/* Waits for the check: pressed before it answered, Save draft skipped the save choice (found clicking, 19 Nov 2026). */}
            <button type="button" style={{ ...tb, opacity: check ? 1 : 0.5 }} data-tour="proposal-review-save" data-review-save disabled={!check || !!busy}
              title={check ? "Keep this draft and go back to the list" : "Opening the proposal…"} onClick={() => guarded("save")}>Save draft</button>
            <button type="button" data-tour="proposal-review-send" data-review-send disabled={!canSend || !!busy}
              title={canSend ? "Email this proposal to the customer" : sendLine(check)}
              style={{ ...tb, background: "#fff", color: "#0B1C24", borderColor: "#fff", opacity: canSend && !busy ? 1 : 0.45, cursor: canSend && !busy ? "pointer" : "not-allowed" }}
              onClick={() => guarded("send")}>{busy === "Sending…" ? "Sending…" : "Send to customer"}</button>
          </>
        ) : (
          <button type="button" data-tour="proposal-review-update-information" data-review-refresh
            style={{ ...tb, background: "#fff", color: "#0B1C24", borderColor: "#fff" }}
            title="Make a new draft of this proposal with today's prices, dates, maps and the customer's locations"
            onClick={() => setRefreshing(true)}>Update information</button>
        )}
      </div>

      <div style={{ flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: "minmax(0,1fr) 340px" }}>
        {/* ── The paper ─────────────────────────────────────────────────── */}
        <div data-review-paper style={{ background: C.canvas, padding: 16, overflow: "auto" }}>
          <div style={{ background: "#fff", maxWidth: 800, margin: "0 auto", borderRadius: 4, boxShadow: "0 2px 10px rgba(0,0,0,.15)" }}>
            {check ? <div className="bx-doc" dangerouslySetInnerHTML={{ __html: html }} /> : <div role="status" style={{ padding: 40, textAlign: "center", color: C.muted }}>Opening the proposal…</div>}
          </div>
        </div>

        {/* ── The side panel ────────────────────────────────────────────── */}
        <div data-review-side style={{ borderLeft: `1px solid ${C.line}`, padding: 14, display: "flex", flexDirection: "column", gap: 12, background: "#fff", overflow: "auto" }}>
          {/* A sent proposal stays exactly as it is: no What's wrong fixes on it (found clicking on :5173, 19 Nov 2026). */}
          {check && !check.ready && check.status === "draft" && (
            <div data-tour="proposal-review-wrong" data-review-wrong style={{ ...boxStyle, background: C.badBg, borderColor: C.badLine }}>
              <h5 style={{ margin: "0 0 6px", fontSize: 13 }}>{wrongHeading(check)}</h5>
              <div data-wrong-intro style={{ color: C.muted, fontSize: 12.5, marginBottom: 8 }}>{WRONG_INTRO}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 12.5 }}>
                {problems.map((p, i) => (
                  <div key={`${p.kind}-${p.token || p.widget_id || p.name || i}`} data-wrong={p.kind}
                    style={i ? { borderTop: `1px solid ${C.badLine}`, paddingTop: 7 } : undefined}>
                    {p.kind === "field" && (
                      <>
                        <b>{p.text}</b>
                        {plainFieldHelp(p) && <div style={{ color: C.muted }}>{plainFieldHelp(p)}</div>}
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 5 }}>
                          <input data-field-input={p.token} aria-label={p.label} style={{ ...inp, width: 120 }} value={fieldValues[p.token || ""] || ""}
                            placeholder={(p.help || "").split(": ")[1] || "Type it here"}
                            onChange={(e) => setFieldValues((v) => ({ ...v, [p.token || ""]: e.target.value }))} />
                          {p.fixes?.includes("Save for every proposal") && (
                            <button type="button" style={btn} data-field-save={p.token} disabled={!!busy || !(fieldValues[p.token || ""] || "").trim()}
                              onClick={() => void act("Saving…", async () => {
                                await api.put<any>("/proposal-flow/fields", { fields: [{ field_key: p.token, label: p.label, value: fieldValues[p.token || ""].trim() }] });
                                return `${p.label} saved for every proposal.`;
                              })}>Save for every proposal</button>
                          )}
                        </div>
                        <button type="button" data-field-once={p.token} disabled={!!busy || !(fieldValues[p.token || ""] || "").trim()}
                          style={{ border: 0, background: "none", color: C.oliver, padding: 0, textDecoration: "underline", cursor: "pointer", fontSize: 12, fontWeight: 600, marginTop: 4 }}
                          onClick={() => void act("Saving…", async () => {
                            await api.post<any>(`/proposal-flow/proposals/${proposalId}/field`, { token: p.token, value: fieldValues[p.token || ""].trim() });
                            return `${p.label} set on this proposal only.`;
                          })}>Use on this proposal only</button>
                      </>
                    )}
                    {p.kind === "customer" && (
                      <>
                        <b>{p.text}</b> (on the customer record)
                        <ul style={{ margin: "4px 0", paddingLeft: 18 }}>{(p.facts || []).map((f) => <li key={f.key} data-wrong-fact={f.key}>{f.text}</li>)}</ul>
                        <button type="button" style={btn} data-tour="proposal-review-fix" data-review-fix onClick={() => setFixing(true)}>Fix it on the customer record</button>
                      </>
                    )}
                    {p.kind === "service" && (
                      <>
                        <b>{p.text}</b>
                        <div style={{ color: C.muted }}>To add it: Invoicing &amp; Administration &gt; Products &amp; Services, add the service with its price, then make the proposal again. To leave it out, do nothing.</div>
                      </>
                    )}
                    {p.kind === "measure" && (
                      <>
                        <b>{p.text}</b>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 5 }}>
                          <button type="button" style={btn} data-measure-map={p.location_id || ""} onClick={() => measureFor(p)}>Measure on the map</button>
                          <button type="button" style={btn} data-measure-type={p.location_id || ""} onClick={() => typeSizeFor(p)}>Type the size</button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
          {check?.template_updated && (
            <div data-review-template-updated style={{ ...boxStyle, background: "#EEF2F6", borderColor: "transparent", fontSize: 12.5 }}>
              {templateUpdatedLine(check.template_updated)}{" "}
              <button type="button" style={{ border: 0, background: "none", color: C.oliver, padding: 0, textDecoration: "underline", cursor: "pointer", fontWeight: 600, fontSize: 12.5 }}
                data-review-template-refresh onClick={() => setRefreshing(true)}>Update information</button>
            </div>
          )}
          {check && check.status !== "draft" && (
            <div data-review-not-draft style={{ ...boxStyle, background: "#EEF2F6", borderColor: "transparent", fontSize: 12.5 }}>
              This proposal is {check.status === "sent" ? "sent" : check.status}. It stays exactly as it is. <b>Update information</b> makes a new draft with today's prices, dates, maps and the customer's locations.
            </div>
          )}
          {/* A proposal already sent is not "ready to send" (found clicking 19 Nov 2026). */}
          {check && check.ready && check.status === "draft" && (
            <div data-review-ready style={{ ...boxStyle, background: C.okBg, borderColor: "transparent", color: C.ok }}><b>Ready to send.</b> Nothing is missing.</div>
          )}

          {check && (
            <div data-tour="proposal-review-numbers" data-review-numbers style={boxStyle}>
              <h5 style={{ margin: "0 0 6px", fontSize: 13 }}>Numbers</h5>
              <div style={{ overflowX: "auto" }}>
                <table style={{ borderCollapse: "collapse", width: "100%", fontSize: 12.5 }}>
                  <thead><tr>
                    <th style={th}>Location</th><th style={{ ...th, textAlign: "right" }}>Per storm</th><th style={{ ...th, textAlign: "right" }}>Season</th>
                  </tr></thead>
                  <tbody>
                    {check.numbers.locations.map((r) => {
                      const key = r.location_id || "";
                      const open = openLoc === key;
                      return [
                        <tr key={key} data-numbers-row={key}>
                          <td style={td}>
                            <button type="button" aria-expanded={open} data-numbers-open={key} onClick={() => setOpenLoc(open ? null : key)}
                              style={{ border: 0, background: "none", padding: 0, cursor: "pointer", color: C.oliver, fontWeight: 600, textAlign: "left", fontSize: 12.5 }}>{open ? "▾" : "▸"} {r.name}</button>
                          </td>
                          <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>{usd(r.per_storm)}</td>
                          <td style={{ ...td, textAlign: "right", whiteSpace: "nowrap" }}>{usd(r.once_a_season)}</td>
                        </tr>,
                        open && (
                          <tr key={`${key}-lines`}><td colSpan={3} style={{ ...td, background: "#F8FAFC" }}>
                            <div style={{ display: "grid", gap: 6 }}>
                              {r.lines.map((l) => (
                                <LineEditor key={l.widget_id} line={l} disabled={!!busy || (check.status !== "draft")}
                                  onSave={(body) => act("Saving…", async () => {
                                    await api.patch<any>(`/proposal-flow/proposals/${proposalId}/line`, { widget_id: l.widget_id, ...body });
                                    return `${l.name} changed on this proposal.`;
                                  })} />
                              ))}
                            </div>
                          </td></tr>
                        ),
                      ];
                    })}
                    {check.numbers.locations.length > 1 && (
                      <tr data-numbers-all>
                        <td style={td}><b>All {check.numbers.locations.length}</b></td>
                        <td style={{ ...td, textAlign: "right" }}><b>{usd(check.numbers.per_storm)}</b></td>
                        <td style={{ ...td, textAlign: "right" }}><b>{usd(check.numbers.once_a_season)}</b></td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>Open a location to change How many and Price each for this proposal. Prices are your own services and prices.</div>
            </div>
          )}

          {(!check || check.status === "draft") && <div data-review-sendline role="status" style={{ color: C.muted, fontSize: 12 }}>
            {busy && busy !== "Sending…" ? busy : sendLine(check)}
            {!canSend && customerReason(check) ? ` ${customerReason(check)}` : ""}
          </div>}
          {say && <div data-review-say role="status" style={{ fontSize: 12.5, background: "#EEF2F6", borderRadius: 6, padding: "6px 9px" }}>{say}</div>}
          {loadErr && <div role="alert" style={{ fontSize: 12.5, color: C.bad }}>{loadErr}</div>}
        </div>
      </div>

      {fixing && customer && check && (
        <CustomerRecordDrawer
          customer={customer} outlined={outlinedBoxes(check)} locationCount={check.location_count || 0}
          onClose={() => setFixing(false)}
          onSave={async (patch) => {
            await api.patch<any>(`/contacts/${customer.contact_id}`, patch);
            setFixing(false);
            const next = await load();
            setSay(next && sendIsOn(next) ? "Customer saved. The proposal now reads the record, and Send is on." : "Customer saved. The proposal now reads the record.");
          }}
        />
      )}

      {locationsFor && check && (locationsFor.customer || customer) && (
        <LocationsDialog
          api={api}
          customerId={(locationsFor.customer || customer)!.contact_id}
          customerName={(locationsFor.customer || customer)!.name || "this customer"}
          ticked={locationsFor.customer ? null : (check.numbers.locations.map((r) => r.location_id).filter(Boolean) as string[])}
          title={locationsFor.title}
          needsMaps={templateNeedsMaps(check.document)}
          measureApi={{ get: api.get, post: api.post, patch: api.patch, put: api.put || (api.patch as any) }}
          onClose={() => setLocationsFor(null)}
          onSave={async (ids) => {
            const other = locationsFor.customer;
            const r = await api.post<any>(`/proposal-flow/proposals/${proposalId}/locations`, { location_ids: ids, ...(other ? { contact_id: other.contact_id } : {}) });
            const d = r?.data ?? r;
            setLocationsFor(null);
            await load();
            setSay(other
              ? `This draft is now for ${other.name}, ${ids.length} location${ids.length === 1 ? "" : "s"}. It refilled from their record.`
              : `Locations changed: ${d.added || 0} added, ${d.removed || 0} taken out, ${d.kept || 0} kept as they were.`);
          }}
        />
      )}

      {asTemplate && (
        <SaveAsTemplateDialog api={api} proposalId={proposalId} onClose={() => setAsTemplate(false)}
          onSaved={(msg) => { setAsTemplate(false); setSay(msg); }} />
      )}

      {choiceFor && check?.template_edit && (
        <SaveChoiceDialog
          edit={check.template_edit}
          customerName={customer?.name || ""}
          onClose={() => setChoiceFor(null)}
          onChoose={async (choice) => {
            const r = await api.post<any>(`/proposal-flow/proposals/${proposalId}/template-choice`, { choice });
            const d = r?.data ?? r;
            const action = choiceFor;
            setChoiceFor(null);
            const said = choice === "template"
              ? `${d.created ? `Saved as your own template ${d.template_name}.` : `${d.template_name} updated.`} Future proposals from it get these changes.`
              : "Saved for this customer only. The template stays as it is.";
            const next = await load();
            if (action === "send") {
              if (next && sendIsOn(next)) { await send(); return; }
              setSay(`${said} Not sent yet: ${sendLine(next)}`);
              return;
            }
            onClose(`${said} Saved${check?.title ? ` “${check.title}”` : ""} as a draft.`);
          }}
        />
      )}

      {refreshing && (
        <UpdateInformation api={api} proposalId={proposalId} onClose={() => setRefreshing(false)}
          onMade={(id, msg) => { setRefreshing(false); if (onOpenProposal) onOpenProposal(id, msg); else onClose(msg); }} />
      )}

      {measuring && (
        <MeasurePropertyDialog
          z={1300}
          onClose={() => setMeasuring(null)}
          proposalId={proposalId}
          contactId={measuring.contactId}
          startAddress={measuring.address}
          onSaved={(msg) => {
            setMeasuring(null);
            void act("Measuring again…", async () => {
              const r = data(await api.post<any>(`/proposal-flow/proposals/${proposalId}/remeasure`));
              return `${msg} ${r.changed ? `${r.changed} line${r.changed === 1 ? "" : "s"} counted again from the map.` : "No line changed: keep or draw a Paved lot (parking) or Walks (sidewalk) shape and save the map."}`;
            });
          }}
        />
      )}
    </div>
  );
}

const th: React.CSSProperties = { borderBottom: `1px solid ${C.line}`, padding: "5px 6px", textAlign: "left", fontSize: 11, textTransform: "uppercase", letterSpacing: ".04em", color: C.muted };
const td: React.CSSProperties = { borderBottom: `1px solid ${C.line}`, padding: "5px 6px", verticalAlign: "top" };

/** One line of a location: How many and Price each, changed in place and saved when the box is left. */
function LineEditor({ line, disabled, onSave }: { line: NumberLine; disabled: boolean; onSave: (body: { quantity?: number; unit_price?: number }) => void }) {
  const [qty, setQty] = useState(String(line.quantity));
  const [price, setPrice] = useState(String(line.unit_price));
  useEffect(() => { setQty(String(line.quantity)); setPrice(String(line.unit_price)); }, [line.quantity, line.unit_price]);
  const commit = () => {
    const q = Number(qty); const p = Number(price);
    const body: { quantity?: number; unit_price?: number } = {};
    if (qty.trim() !== "" && Number.isFinite(q) && q >= 0 && q !== line.quantity) body.quantity = q;
    if (price.trim() !== "" && Number.isFinite(p) && p >= 0 && p !== line.unit_price) body.unit_price = p;
    if (Object.keys(body).length) onSave(body);
  };
  const small: React.CSSProperties = { ...inp, width: 72, padding: "4px 6px", fontSize: 12.5, textAlign: "right" };
  return (
    <div data-line={line.widget_id} style={{ display: "grid", gap: 3 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <span style={{ fontWeight: 600 }}>{line.name}{line.minimum_applies ? " (minimum)" : ""}</span>
        <span style={{ whiteSpace: "nowrap" }}>{usd(line.amount)}{line.cadence ? ` ${line.cadence}` : ""}</span>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", color: C.muted, fontSize: 12 }}>
        <label>How many <input data-line-qty={line.widget_id} aria-label={`How many: ${line.name}`} inputMode="decimal" style={small} value={qty} disabled={disabled}
          onChange={(e) => setQty(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} /></label>
        <label>Price each <input data-line-price={line.widget_id} aria-label={`Price each: ${line.name}`} inputMode="decimal" style={small} value={price} disabled={disabled}
          onChange={(e) => setPrice(e.target.value)} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} /></label>
        {line.unit_label && <span>{line.unit_label}</span>}
        {line.minimum ? <span>min {usd(line.minimum)}</span> : null}
        {line.unmeasured && <span style={{ color: C.bad, fontWeight: 600 }}>No measurement for {line.unmeasured}</span>}
      </div>
    </div>
  );
}

/**
 * The customer record, over the proposal (mockup: the drawer). The boxes the
 * send is waiting for are outlined. Saving refreshes the proposal behind it.
 */
function CustomerRecordDrawer({ customer, outlined, locationCount, onClose, onSave }: {
  customer: NonNullable<Check["customer"]>;
  outlined: { business: boolean; contact: boolean; email: boolean };
  locationCount: number;
  onClose: () => void;
  onSave: (patch: Record<string, unknown>) => Promise<void>;
}) {
  const [f, setF] = useState({
    business: customer.company_name || (customer.type === "business" ? customer.name || "" : ""),
    first: customer.first_name || "", last: customer.last_name || "",
    email: customer.email || "", phone: customer.phone || "", placeholder: !!customer.placeholder,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const type = customer.type;
  const set = (k: "business" | "first" | "last" | "email" | "phone") => (e: React.ChangeEvent<HTMLInputElement>) => setF((x) => ({ ...x, [k]: e.target.value }));
  const lab: React.CSSProperties = { display: "flex", flexDirection: "column", gap: 3, fontSize: 12, fontWeight: 600, color: C.muted };
  const box = (red: boolean): React.CSSProperties => ({ ...inp, width: "100%", padding: "7px 9px", borderColor: red ? C.bad : C.line2 });

  async function save() {
    const refusal = customerFormRefusal({ ...f, type });
    if (refusal) { setErr(refusal); return; }
    setBusy(true); setErr("");
    try { await onSave(customerPatch({ ...f, type })); } catch (e) { setErr(`The customer was not saved: ${apiErrorMessage(e)}`); setBusy(false); }
  }

  return (
    <div data-customer-drawer role="dialog" aria-label="Customer record"
      style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: "min(420px,100vw)", background: "#fff", borderLeft: `1px solid ${C.line2}`, boxShadow: "-12px 0 40px rgba(0,0,0,.25)", padding: 18, zIndex: 1010, overflow: "auto", color: C.ink }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <h2 style={{ fontSize: "1.1rem", margin: 0 }}>{customer.name || "Customer"}</h2>
        {customer.placeholder && <span style={{ background: C.warnBg, color: C.warn, borderRadius: 999, padding: "1px 9px", fontSize: 11.5, fontWeight: 700 }}>Placeholder</span>}
        <span style={{ flex: 1 }} />
        <button type="button" style={btn} data-drawer-close onClick={onClose}>Close</button>
      </div>
      <div style={{ color: C.muted, fontSize: 12, margin: "4px 0 12px" }}>OLIVER &gt; Customers &gt; Contacts &gt; {customer.name || "this customer"}. The boxes the proposal needs are outlined.</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {type === "business" && <label style={lab}>Business name<input data-drawer-field="business" style={box(outlined.business)} value={f.business} onChange={set("business")} /></label>}
        <label style={lab}>{type === "business" ? "Contact first name" : "First name"}<input data-drawer-field="first" style={box(outlined.contact || (type === "individual" && outlined.business))} value={f.first} onChange={set("first")} /></label>
        <label style={lab}>{type === "business" ? "Contact last name" : "Last name"}<input data-drawer-field="last" style={box(outlined.contact || (type === "individual" && outlined.business))} value={f.last} onChange={set("last")} /></label>
        <label style={lab}>Email<input data-drawer-field="email" style={box(outlined.email)} value={f.email} onChange={set("email")} /></label>
        <label style={lab}>Phone<input data-drawer-field="phone" style={box(false)} value={f.phone} onChange={set("phone")} placeholder="Optional" /></label>
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
          <input type="checkbox" data-drawer-field="placeholder" checked={f.placeholder} onChange={(e) => setF((x) => ({ ...x, placeholder: e.target.checked }))} /> Still a placeholder
        </label>
        {err && <div role="alert" style={{ color: C.bad, fontSize: 13 }}>{err}</div>}
        <button type="button" data-drawer-save disabled={busy} onClick={() => void save()}
          style={{ ...btn, background: C.oliver, borderColor: C.oliver, color: "#fff", padding: "8px 13px", fontSize: 13 }}>{busy ? "Saving…" : "Save customer"}</button>
        <div style={{ color: C.muted, fontSize: 12 }}>
          Saving refreshes the proposal behind this drawer.{locationCount ? ` ${locationCount} location${locationCount === 1 ? " stays" : "s stay"} as ${locationCount === 1 ? "it is" : "they are"}.` : ""}
        </div>
      </div>
    </div>
  );
}

export default ProposalReview;
