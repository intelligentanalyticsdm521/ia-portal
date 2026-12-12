// AddCustomerDrawer — the ONE "add" drawer for SPARK contacts and OLIVER customers.
//
// Scope: knowledge-base\scopes-and-research\SCOPE_ADD_CONTACT_SHARED_2026-11-17.md
// Mockup (approved by Brandon 17 Nov 2026, "agreed to your mockup"):
//   knowledge-base\walks\MOCKUP_ADD_CONTACT_SHARED_2026-11-17.html
//
// Opened by SPARK > Contacts > + New contact, SPARK > Contacts > Companies > + New
// company (on Business), OLIVER > Customers > + New customer, the new job and job
// form quick adds, the customer search's + New customer and the proposal start box.
// The top is identical everywhere; only the colored box near the bottom changes
// with the product. Top to bottom, as the mockup draws it:
//
//   Who is this?              Individual | Business
//   Individual                The person (First, Last, Email rows, Phone rows) ·
//                             Address / Service address · "This person works at a
//                             business I already have" (Business, Role there, Title)
//   Business                  The business (Business name *) · Main contact (Primary)
//                             · Business phone and email · Billing address ·
//                             How many locations? One | Several (cards, a contact at
//                             each) · More about this business (optional)
//   For SPARK / For OLIVER    the product's own box
//   the duplicate check       above the buttons; nothing is joined without a button
//   Cancel · Save contact / Create customer / Create customer and continue
//
// It saves through LUMEN's one writer (POST /api/v1/customers) from both products,
// the way the Locations and People cards on an OLIVER customer already read LUMEN.
// From an OLIVER door it then tells OLIVER (POST /contacts/announce) so QuickBooks
// and the "Add your first customer" task run as they do today.
//
// The rules live in lib/customers/addCustomerModel.ts and duplicateModel.ts (pure,
// tested). Gate D: test/addCustomerParity.test.ts lists every control of the old
// create forms and fails while one has no home here.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IadmModal } from "../IadmModal";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useOliverApi } from "../../hooks/useOliverApi";
import { apiErrorMessage } from "../../lib/apiErrorMessage";
import { planLimitFromError, type PlanLimit } from "../../lib/planLimit";
import { PlanLimitBox } from "../planLimit/PlanLimit";
import { marketingAfterRoleChange } from "../../lib/contactCompany";
import { ROLE_HELP } from "../../lib/customerModel";
import { PRODUCT_COLORS } from "../../config/productTheme";
import { CompanyTypeahead, resolveCompanyChoice } from "./CompanyTypeahead";
import { ContactPointRows, addInputCls, addLabelCls, addGroupHeadCls } from "./ContactPointRows";
import { PersonFields } from "./PersonFields";
import { AddressRow, ChoiceCards, LocationRows } from "./LocationRows";
import { DuplicateCheck } from "./DuplicateCheck";
import { SparkExtras } from "./SparkExtras";
import { OliverExtras } from "./OliverExtras";
import {
  ADD_DOORS, BUSINESS_POINT_LABELS, ROLE_OPTIONS, OLD_ADD_FORMS_KEPT,
  initialAddState, saveProblems, toSaveBody, matchKey, worthChecking, readyToCheck, CHECK_DEBOUNCE_MS, recordName,
  savedLines, savedSentence, typedNote, savedNextSteps, savedOpenLink, usedRecordFor, usedDetailsLines, usedHeadline, savedOnRecordLine, openedOnRecordLine, apiRefusal, mainContactUnknown,
  type AddDoorKey, type AddCustomerState, type CompanyRoleChoice, type CustomerKind, type SavedAnswer,
} from "../../lib/customers/addCustomerModel";
import {
  decisionFrom, holdReason, keepAnswers, liveMatches, matchId, savesOnPress, isBusinessContact, inlineMatchWords, inlineMatchField, footerMatches, holdChoices, holdIsInline,
  type Answers, type AnswerId, type CustomerMatch,
} from "../../lib/customers/duplicateModel";

/** OLIVER's blue on its own screens (the mockup's --oliver), SPARK's Coral. */
const ACCENT = { spark: PRODUCT_COLORS.spark, oliver: "#1A7DB5" } as const;
const ACCENT_BG = { spark: "#FDEDE8", oliver: "#E8F3F8" } as const;

/** What a door gets back: the record, by both products' ids. */
export interface AddedCustomer extends SavedAnswer {
  /** Codex r7: the details shown in the Saved box after a same-email one-press save. */
  used_details?: string[];
  /** Codex r8: the note typed on New contact, saved on this record, shown in the Saved box. */
  note_saved?: string;
  /** The name the drawer saved ("Northgate Property Management", "Dana Whitfield"). */
  name: string;
  type: CustomerKind;
}

export interface AddCustomerDrawerProps {
  open: boolean;
  door: AddDoorKey;
  onClose: () => void;
  /** Called once the record is saved. "…and continue" doors close here; page doors show the Saved box first. */
  onCreated: (added: AddedCustomer) => void;
  /** Boxes to start filled (the quick add links, a name typed into a search). */
  seed?: Partial<AddCustomerState>;
  /**
   * Gate D: opens the page's OLD create form, so old and new can be walked side by side.
   * Shown while OLD_ADD_FORMS_KEPT; removed with the old forms on Brandon's Pass.
   */
  onOpenOld?: () => void;
}

export function AddCustomerDrawer({ open, door: doorKey, onClose, onCreated, seed, onOpenOld }: AddCustomerDrawerProps) {
  const door = ADD_DOORS[doorKey];
  const product = door.product;
  const oliver = product === "oliver";
  const accent = ACCENT[product];
  const accentBg = ACCENT_BG[product];
  const continues = /continue/i.test(door.save);
  const { post, ready } = useSparkApi();
  const oliverApi = useOliverApi();
  const navigate = useNavigate();

  const [s, setS] = useState<AddCustomerState>(() => initialAddState(door, seed));
  const patch = useCallback((p: Partial<AddCustomerState>) => setS((cur) => ({ ...cur, ...p })), []);
  const [matches, setMatches] = useState<CustomerMatch[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limit, setLimit] = useState<PlanLimit | null>(null);
  const [saved, setSaved] = useState<AddedCustomer | null>(null);
  const [note, setNote] = useState<string | null>(null);
  /** Why Save is waiting on the duplicate check; shown under that box, where the answer is pressed. */
  const [hold, setHold] = useState<string | null>(null);
  /** The matchKey the look-up last answered for. */
  const checkedKey = useRef<string>("");
  /** Matches that have been drawn in the drawer (a starting answer is never applied unseen). */
  const shown = useRef<Set<string>>(new Set());
  const dupRef = useRef<HTMLDivElement | null>(null);

  // A fresh form every time it opens (and when the door changes under it).
  useEffect(() => {
    if (!open) return;
    setS(initialAddState(ADD_DOORS[doorKey], seed));
    setMatches([]); setAnswers({}); setError(null); setHold(null); setLimit(null); setSaved(null); setNote(null);
    checkedKey.current = ""; shown.current = new Set();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, doorKey]);

  // N-SPARK-DOMAIN-BOX-WITH-LINKED-BUSINESS (19 Nov 2026): a LINKED business is where this
  // person goes, so "file under <same email domain>" is never offered beside it (shown or saved).
  const linkedAccountId = s.type === "individual" && s.works ? s.worksAccountId : null;
  const shownMatches = useMemo(() => liveMatches(matches, linkedAccountId), [matches, linkedAccountId]);

  useEffect(() => { for (const m of shownMatches) shown.current.add(matchId(m)); }, [shownMatches]);

  /** The read-only look-up. Returns the matches it found (also kept in state). */
  const runCheck = useCallback(async (state: AddCustomerState): Promise<CustomerMatch[]> => {
    const key = matchKey(state);
    if (!worthChecking(state)) { checkedKey.current = key; setMatches([]); return []; }
    setChecking(true);
    try {
      const r = await post<{ data?: { matches?: CustomerMatch[] } }>("/api/v1/customers/match", toSaveBody(state, door));
      const found = r?.data?.matches || [];
      checkedKey.current = key;
      setMatches(found);
      setAnswers((a) => keepAnswers(found, a));
      return found;
    } catch {
      // The look-up failing must not stop a save: the writer checks again and answers 409.
      checkedKey.current = key;
      return [];
    } finally { setChecking(false); }
  }, [post, door]);

  // "Runs when the email, phone or business name box is left": any box in the form
  // losing focus asks again, but only when one of those values actually changed.
  const onFormBlur = useCallback(() => {
    if (!ready || saved) return;
    if (matchKey(s) !== checkedKey.current) void runCheck(s);
  }, [ready, saved, s, runCheck]);

  // Codex r9: the look-up runs while typing (a full email or phone, after a short pause), not only when a box is left.
  useEffect(() => {
    if (!open || !ready || saved || !readyToCheck(s) || matchKey(s) === checkedKey.current) return;
    const id = window.setTimeout(() => void runCheck(s), CHECK_DEBOUNCE_MS);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, ready, saved, matchKey(s), s.person.first, s.person.last]);

  // Linking (or unlinking) the business is picked from a list, not typed, so no box is left
  // with the new answer in it: ask again when the link changes after a look-up has run.
  useEffect(() => {
    if (!open || !ready || saved || !checkedKey.current) return;
    if (matchKey(s) !== checkedKey.current) void runCheck(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.works, s.worksAccountId]);

  const problems = useMemo(() => saveProblems(s), [s]);

  /** Codex r4: set by "Quote <first> as a homeowner": once saved, go straight to that homeowner's quote. */
  const quoteAfter = useRef(false);
  function quoteAsHomeowner(key: string) {
    const next = { ...answers, [key]: "use" as AnswerId };
    setAnswers(next); setHold(null);
    quoteAfter.current = true;
    void save(next);
  }

  /** An answer pressed on a match card (foot of the form or inline under the email). */
  function pressAnswer(key: string, a: AnswerId, openAfter = false) {
    const next = { ...answers, [key]: a };
    setAnswers(next); setHold(null);
    // Same email, "add these details": that press IS the save (one save, not press then Save again).
    const m = shownMatches.find((x) => matchId(x) === key);
    if (m && savesOnPress(m, a) && !saving && problems.length === 0) void save(next, openAfter);
  }

  async function save(pressed?: Answers, openAfter = false) {
    setError(null); setHold(null); setLimit(null); setNote(null);
    if (problems.length) { setError(problems[0]); return; }
    setSaving(true);
    try {
      let found = matches;
      if (matchKey(s) !== checkedKey.current) found = await runCheck(s);
      found = liveMatches(found, linkedAccountId);
      const live = keepAnswers(found, pressed ?? answers);
      const inlineOn = !biz && !oliver;
      const why = holdReason(found, live, shown.current, inlineOn);
      if (why) {
        setHold(why);
        window.setTimeout(() => (document.querySelector('[data-testid="add-dup-hold"]') || dupRef.current)?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
        return;
      }
      // Q8 (8 Dec 2026): a business typed on the Individual form is made here, then this person is linked to it.
      let toSave = s;
      if (s.type === "individual" && s.works && s.worksNew && !s.worksAccountId) {
        const id = await resolveCompanyChoice({ accountId: null, name: s.worksAccountName, createNew: true }, post);
        toSave = { ...s, worksAccountId: id, worksNew: false };
      }
      const body = toSaveBody(toSave, door, decisionFrom(found, live));
      const r = await post<{ data: SavedAnswer; limit_note?: unknown }>("/api/v1/customers", body);
      // Codex r4: a person who is also a contact at a business and was made a homeowner customer too.
      const asHomeowner = found.some((m) => isBusinessContact(m, product) && live[matchId(m)] === "use");
      const usedRec = usedRecordFor(r.data, recordName(s), found, live as Record<string, string>, matchId);
      const usedMatch = found.find((m) => live[matchId(m)] === "use" && m.kind === "person");
      const usedDetails = usedMatch && !oliver && savesOnPress(usedMatch, "use") ? usedDetailsLines(usedMatch, s) : undefined;
      const added: AddedCustomer = { ...usedRec.answer, name: usedRec.name, type: s.type, as_homeowner: asHomeowner, used_details: usedDetails };
      // 8 Dec 2026 (Brandon, Q4): the note typed on New contact is saved with the record, to the same
      // notes the contact's Notes tab reads. A refused note never undoes the save: the owner is told.
      const noteText = !oliver ? typedNote(s) : "";
      const noteOwner = added.kind === "company" ? added.account_id : added.contact_id;
      if (noteText && noteOwner) {
        try {
          await post(`/api/v1/customers/${added.kind}/${noteOwner}/notes`, { content: noteText });
          added.note_saved = noteText;
        } catch (e) {
          setNote(`Saved. The note could not be saved (${apiErrorMessage(e)}). Add it from the contact's Notes tab.`);
        }
      }
      // OLIVER hears about its new customer: QuickBooks and the first-customer task, as today.
      if (oliver && added.legacy_oliver_uuid) {
        try {
          await oliverApi.post("/contacts/announce", { contact_id: added.legacy_oliver_uuid, promoted: !!added.promoted });
        } catch (e) {
          setNote(`Saved. OLIVER could not be told right now (${apiErrorMessage(e)}); QuickBooks will pick this customer up on its next sync.`);
        }
      }
      onCreated(added);
      // Codex r12: the one press on the match card saves AND opens that person's record, with the Saved line on the record.
      if (openAfter && usedMatch && usedMatch.kind === "person" && !oliver && !continues) {
        quoteAfter.current = false;
        onClose();
        navigate(`/app/services/spark_contacts?contactId=${usedMatch.id}`, { state: { savedLine: savedOnRecordLine(usedRec.name, usedDetails, added.note_saved), savedNote: !!added.note_saved } });
        return;
      }
      if (quoteAfter.current && !continues) {
        quoteAfter.current = false;
        const q = savedNextSteps(door, added).find((n) => n.key === "quote");
        if (q) { onClose(); navigate(q.to); return; }
      }
      quoteAfter.current = false;
      if (!continues) setSaved(added);
    } catch (err) {
      const lim = planLimitFromError(err);
      if (lim) { setLimit(lim); return; }
      const refusal = apiRefusal(err);
      if (refusal?.status === 409 && refusal.body.code === "duplicate_needs_choice") {
        const found = (refusal.body.matches as CustomerMatch[]) || [];
        checkedKey.current = matchKey(s);
        setMatches(found);
        setAnswers((a) => keepAnswers(found, a));
        const inlineOn = !biz && !oliver;
        const kept = keepAnswers(found, answers);
        setHold(holdReason(found, kept, new Set(found.map(matchId)), inlineOn) || "This might already be in your records. Choose an answer in the box above, then save.");
        window.setTimeout(() => (document.querySelector('[data-testid="add-dup-hold"]') || dupRef.current)?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
        return;
      }
      setError(apiErrorMessage(err));
    } finally { setSaving(false); }
  }

  const biz = s.type === "business";
  const footerAndInline = !biz && !oliver ? shownMatches : [];
  const tour = oliver
    ? { first: "customer-first-name", last: "customer-last-name", email: "customer-email", save: "save-customer" }
    : { first: "contact-first-name", last: "contact-last-name", email: "contact-email", save: "save-contact" };

  /** "Open Jordan" from the form saves nothing: the record opens with one line saying so and what was left out (Codex r13). */
  function openMatch(m: CustomerMatch, to: string) {
    const used = usedDetailsLines(m, s);
    onClose();
    navigate(to, { state: { savedLine: openedOnRecordLine(String(m.name || ""), used, typedNote(s)), savedNote: false } });
  }

  /** The "already in your contacts" card: at the top under the name, and again right under the field that matched (Codex r12). */
  function inlineCard(m: CustomerMatch, where: "top" | "email" | "phone") {
    const w = inlineMatchWords(m);
    if (!w) return null;
    return (
      <div key={`${where}-${matchId(m)}`} role="status" data-testid={where === "top" ? "add-inline-match" : "add-inline-match-field"} data-inline-where={where}
        className="flex flex-wrap items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-[13px] text-amber-950">
        <span className="min-w-0 flex-1 basis-48 font-semibold">{w.text}</span>
        <button type="button" className="rounded-md border border-amber-400 bg-white px-3 py-1 text-[12.5px] font-semibold text-slate-900" data-testid="add-inline-match-press"
          aria-pressed={answers[matchId(m)] === "use"} onClick={() => pressAnswer(matchId(m), "use", true)}>{answers[matchId(m)] === "use" ? "✓ " : ""}{w.button}</button>
        <button type="button" className="rounded-md border border-slate-300 bg-white px-3 py-1 text-[12.5px] font-semibold text-slate-800" data-testid="add-inline-match-open"
          onClick={() => openMatch(m, w.to)}>{w.open}</button>
      </div>
    );
  }

  // RR-o3.2: what to do next with the customer just saved (OLIVER's Contacts door).
  const nextSteps = saved ? savedNextSteps(door, saved) : [];
  const footer = saved ? (
    <>
      <button type="button" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-800"
        data-testid="add-another" onClick={() => {
          setS(initialAddState(door, { type: s.type })); setSaved(null); setMatches([]); setAnswers({}); setNote(null);
          checkedKey.current = ""; shown.current = new Set();
        }}>Add another</button>
      {(() => {
        const open = savedOpenLink(door, saved, saved.name || recordName(s));
        return open ? (
          <button type="button" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-800"
            data-testid="add-open-saved" onClick={() => { onClose(); navigate(open.to); }}>{open.label}</button>
        ) : null;
      })()}
      {/* One accent button per window: with the next steps showing, Quote them is it and Done is plain. */}
      <button type="button"
        className={nextSteps.length ? "rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-800" : "rounded-md px-3 py-1.5 text-[13px] font-semibold text-white"}
        style={nextSteps.length ? undefined : { background: accent }}
        data-testid="add-done" data-tour="add-done" onClick={onClose}>Done</button>
    </>
  ) : (
    <>
      <span className="mr-auto flex items-center gap-3 text-[12px] text-slate-500">
        {OLD_ADD_FORMS_KEPT && onOpenOld && (
          <button type="button" data-testid="add-open-old" className="underline" onClick={onOpenOld}>Compare with the old form</button>
        )}
        {checking && <span>Checking your records…</span>}
      </span>
      <button type="button" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-800" onClick={onClose}>Cancel</button>
      <button type="button" data-tour={tour.save} data-testid="add-save" onClick={() => void save()} disabled={saving || problems.length > 0}
        title={problems[0] || undefined}
        className="rounded-md px-3 py-1.5 text-[13px] font-semibold text-white disabled:opacity-50" style={{ background: accent }}>
        {saving ? door.saving : door.save}
      </button>
    </>
  );

  return (
    <IadmModal open={open} onClose={onClose} product={product} title={door.title} subtitle="The same form in SPARK and OLIVER." footer={footer} size="info">
      <div className="mx-auto flex max-w-[640px] flex-col gap-3.5 p-4" data-testid="add-customer-drawer" data-door={door.key} onBlur={onFormBlur}>
        {saved ? (
          <>
            <div className="rounded-[10px] bg-emerald-50 p-2.5 text-[13px] text-emerald-800" data-testid="add-saved">
              {saved.used_details?.length ? <b>{usedHeadline(saved.name || "")}</b> : <><b>Saved.</b> {savedSentence(s, door, saved)}</>}
              <ul className="ml-[18px] mt-1.5 list-disc text-slate-900">
                {savedLines(s, saved).map((line) => (
                  <li key={line}>
                    {line}
                    {line === "Main contact not known yet" && <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-px text-[11.5px] font-bold text-amber-800">Placeholder</span>}
                  </li>
                ))}
              </ul>
            </div>
            {saved.note_saved && (
              <div className="rounded-[10px] bg-slate-50 p-2.5 text-[13px] text-slate-800" data-testid="add-saved-note">
                <b>Note saved on {saved.name || "this record"}'s Notes tab:</b> {saved.note_saved}
              </div>
            )}
            {note && <div className="text-[12.5px] text-slate-500" role="status">{note}</div>}
            {nextSteps.length > 0 && (
              <div className="flex flex-col gap-2" data-testid="add-next-steps" data-tour="add-next-steps">
                <div className={addGroupHeadCls}><span>What next?</span></div>
                <div className="flex flex-wrap gap-2">
                  {nextSteps.map((n) => (
                    <button key={n.key} type="button" data-testid={`add-next-${n.key}`} data-tour={`add-next-${n.key}`}
                      className={n.primary ? "min-h-[36px] rounded-md px-3 py-1.5 text-[13px] font-semibold text-white" : "min-h-[36px] rounded-md border border-slate-300 bg-white px-3 py-1.5 text-[13px] font-semibold text-slate-800"}
                      style={n.primary ? { background: accent } : undefined}
                      onClick={() => { onClose(); navigate(n.to); }}>
                      {n.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {error && (
              <div role="alert" data-testid={oliver ? "new-customer-error" : "new-contact-error"} className="rounded border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">{error}</div>
            )}
            {limit && <PlanLimitBox limit={limit} testid="new-contact-limit" />}

            <div className="flex flex-col gap-2">
              <div className={addGroupHeadCls}><span>Who is this?</span></div>
              <ChoiceCards<CustomerKind> testid="add-type" value={s.type} accent={accent} accentBg={accentBg}
                onChange={(type) => patch({ type })}
                options={[
                  { value: "individual", title: "Individual", line: "A person. One address.", tour: "add-type-individual" },
                  { value: "business", title: "Business", line: "A company or property. One or several locations.", tour: "add-type-business" },
                ]} />
            </div>

            {!biz ? (
              <>
                <PersonFields testid="add-person" heading="The person" value={s.person} onChange={(person) => patch({ person })}
                  showTitle={false} accent={accent} tour={tour}
                  afterName={!oliver ? shownMatches.map((m) => inlineCard(m, "top")) : null}
                  afterEmail={!oliver ? shownMatches.filter((m) => inlineMatchField(m) === "email").map((m) => inlineCard(m, "email")) : null}
                  afterPhone={!oliver ? shownMatches.filter((m) => inlineMatchField(m) === "phone").map((m) => inlineCard(m, "phone")) : null} />
                <div className="flex flex-col gap-2">
                  <div className={addGroupHeadCls}><span>{oliver ? "Service address" : "Address"}</span></div>
                  <AddressRow testid="add-address" value={s.address} onChange={(address) => patch({ address })} />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex items-end gap-2" data-testid="add-works-at">
                    <div className="flex-1">
                      <CompanyTypeahead label="Business (optional)" placeholder="Works at a business? Search yours, or type a new one" allowCreate help={null} inputTestId="contact-company"
                        value={{ accountId: s.worksAccountId, name: s.worksAccountName, createNew: s.worksNew }}
                        onChange={(c) => patch({ works: c.accountId !== null || c.createNew, worksAccountId: c.accountId, worksAccountName: c.name, worksNew: c.createNew })} />
                    </div>
                    <button type="button" data-testid="add-switch-business" className="mb-1 whitespace-nowrap text-[12.5px] font-semibold underline"
                      style={{ color: accent }} onClick={() => patch({ type: "business" })}>This is a business</button>
                  </div>
                  {s.works && (
                    <>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <label className={addLabelCls}>Role there
                          <select className={addInputCls} data-testid="add-role" value={s.worksRole}
                            onChange={(e) => {
                              const next = e.target.value as CompanyRoleChoice;
                              // Gate D row 7: picking Billing turns Marketing emails off.
                              patch({ worksRole: next, marketing: marketingAfterRoleChange(next, s.marketing) });
                            }}>
                            <option value="">Primary if they have none, else Working</option>
                            {ROLE_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                          </select>
                          <span className="text-[11px] font-normal text-slate-500">
                            {s.worksRole ? ROLE_HELP[s.worksRole] : "Roles decide who gets job updates and who gets invoices. Billing is for OLIVER invoices."}
                          </span>
                        </label>
                      </div>
                      <label className={addLabelCls}>Title
                        <input className={addInputCls} placeholder="Office manager" value={s.worksTitle} onChange={(e) => patch({ worksTitle: e.target.value })} />
                      </label>
                    </>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-2">
                  <div className={addGroupHeadCls}><span>The business</span></div>
                  <label className={addLabelCls}>Business name *
                    <input className={addInputCls} data-tour="add-business-name" data-testid="add-business-name" value={s.businessName}
                      onChange={(e) => patch({ businessName: e.target.value })} autoFocus />
                  </label>
                </div>
                <PersonFields testid="add-main-contact" heading="Main contact" pill="Primary" value={s.main} onChange={(main) => patch({ main })}
                  showTitle accent={accent} tour={tour}
                  unknownNote={s.placeholder ? "Main contact not known yet. You can save now and fill this in later; a proposal can be drafted but not sent until there is a name and an email." : null} />
                {!s.placeholder && mainContactUnknown(s) && (
                  <div className="text-[12px] text-slate-500" data-testid="add-main-unknown-hint">Leave these empty and it is saved as "Main contact not known yet".</div>
                )}
                <div className="flex flex-col gap-2">
                  <div className={addGroupHeadCls}><span>Business phone and email</span></div>
                  <ContactPointRows kind="mixed" noun="row" rows={s.businessPoints} labels={BUSINESS_POINT_LABELS} accent={accent}
                    testid="add-business-points" onChange={(businessPoints) => patch({ businessPoints })} />
                  <div className="text-[12px] text-slate-500">A Billing email here is where invoices go.</div>
                </div>
                <div className="flex flex-col gap-2">
                  <div className={addGroupHeadCls}><span>Billing address</span></div>
                  <AddressRow testid="add-billing-address" value={s.billing} onChange={(billing) => patch({ billing })} />
                </div>
                <LocationRows state={s} onChange={patch} oliver={oliver} accent={accent} accentBg={accentBg} />
                <details className="rounded-[10px] border border-slate-200 px-2.5 py-2" data-testid="add-more-about">
                  <summary className="cursor-pointer text-[12.5px] font-bold text-slate-900">More about this business (optional)</summary>
                  <div className="mt-2 flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-2">
                      <label className={addLabelCls}>Website<input className={addInputCls} placeholder="https://yourbusiness.com" value={s.website} onChange={(e) => patch({ website: e.target.value })} /></label>
                      <label className={addLabelCls}>Industry<input className={addInputCls} placeholder="Property management" value={s.industry} onChange={(e) => patch({ industry: e.target.value })} /></label>
                    </div>
                    <label className={addLabelCls}>Email domain<input className={addInputCls} placeholder="yourbusiness.com" value={s.domain} onChange={(e) => patch({ domain: e.target.value })} /></label>
                    <div className="text-[12px] text-slate-500">People added later with an email at this domain are filed under this business.</div>
                  </div>
                </details>
              </>
            )}

            {oliver
              ? <OliverExtras state={s} onChange={patch} accent={accent} accentBg={accentBg} />
              : <SparkExtras state={s} onChange={patch} accent={accent} accentBg={accentBg} />}

            <div ref={dupRef}>
              <DuplicateCheck matches={footerMatches(shownMatches, !biz && !oliver)} answers={answers} product={product} typedName={recordName(s)} accent={accent}
                onAnswer={(k, a) => pressAnswer(k, a, true)}
                onQuoteAsHomeowner={oliver ? quoteAsHomeowner : undefined} />
              {hold && (
                <div role="alert" data-testid="add-dup-hold" className="mt-2 rounded border border-amber-300 bg-amber-50 p-2 text-xs text-amber-900">
                  <div>{hold}</div>
                  <div className="mt-1.5 flex flex-wrap gap-2" data-testid="add-dup-hold-choices">
                    {holdChoices(footerAndInline, answers).map((c, i) => (
                      <button key={`${c.key}:${c.answer}:${i}`} type="button" aria-pressed={c.pressed}
                        className="rounded-md border border-amber-400 bg-white px-3 py-1 text-[12.5px] font-semibold text-slate-900"
                        onClick={() => { const mm = shownMatches.find((x) => matchId(x) === c.key); if (c.to && mm) openMatch(mm, c.to); else if (c.to) { onClose(); navigate(c.to); } else if (c.answer) pressAnswer(c.key, c.answer, true); }}>{c.pressed ? "✓ " : ""}{c.label}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </IadmModal>
  );
}

export default AddCustomerDrawer;
