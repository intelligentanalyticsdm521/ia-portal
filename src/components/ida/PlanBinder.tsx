// components/ida/PlanBinder.tsx - YOUR PLAN IS A DOCUMENT (approved mockup walks/MOCKUP_PLAN_INTERVIEW_IN_CHAT_2026-11-20
// v6, decision 1; Brandon, 22 Nov 2026: "the actual business plan is just a document that lives here something the
// consultant would hand in a binder. This is just like massive scrolling tons of needs attention.").
//
// ONE section at a time, picked on the left (a row of tabs on a phone): Summary, Where you stand, each strategy,
// Month by month, Check-ins. The Summary is one page: where you stand in two sentences, three goals, three
// priorities, then Approve the plan / Change something / Download PDF. Nothing here asks for anything else.
// The words are the plan's own (LUMEN planHome.js documentOf); this file only draws them.
import type { ReactNode } from "react";
import { HOME_WORDS, changeWords, documentBlocks, documentFileName, trackLine, type DocSection, type DocStrategy, type PlanDocument } from "../../lib/planHome";
import { PIECE_COLOR, type Piece } from "../../lib/businessPlan";
import { makePdf, savePdf } from "../../lib/simplePdf";

const INK = "#0B1020";
const MUTED = "#5A6478";
const LINE = "#E2E6F0";
const UV = "#8B3DFF";
const TINT = "rgba(139,61,255,.08)";
const BTN = "rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold disabled:opacity-50";

function H({ children }: { children: ReactNode }) {
  return <h3 className="m-0 mt-4 text-[14px] font-semibold" style={{ color: INK }}>{children}</h3>;
}
function P({ children, muted }: { children: ReactNode; muted?: boolean }) {
  return <p className="m-0 mt-1 max-w-[62ch] text-[13.5px] leading-[1.55]" style={{ color: muted ? MUTED : INK }}>{children}</p>;
}
function Items({ items }: { items: ReadonlyArray<ReactNode> }) {
  return <ol className="m-0 mt-1 flex max-w-[66ch] list-decimal flex-col gap-1 pl-5 text-[13.5px] leading-[1.5]" style={{ color: INK }}>{items.map((x, i) => <li key={i}>{x}</li>)}</ol>;
}

function Strategy({ s, onWork }: { s: DocStrategy; onWork: (piece: Piece) => void }) {
  if (!s.started) {
    return (
      <>
        <P muted>{s.empty}</P>
        {s.state !== "soon" && <div className="mt-3"><button type="button" className={BTN} style={{ borderColor: INK, background: INK, color: "#fff" }} onClick={() => onWork(s.piece)} data-binder-work={s.piece}>{HOME_WORDS.workHere}</button></div>}
      </>
    );
  }
  return (
    <>
      {s.goal && (<><H>The goal</H><P>{s.goal}</P></>)}
      {s.how && (<><H>How</H><P>{s.how}</P></>)}
      {s.ida.length > 0 && (<><H>IDA, in your products</H><Items items={s.ida.map((c) => <>{c.product ? <b>{c.product}: </b> : null}{c.title}{c.change ? ` (your change: ${c.change})` : ""}</>)} /></>)}
      {s.you.length > 0 && (<><H>You</H><Items items={s.you.map((c) => <>{c.title}{c.change ? ` (your change: ${c.change})` : ""}</>)} /></>)}
      {s.gaps.length > 0 && (<><H>Gaps it closes</H><P>{s.gaps.join("; ")}.</P></>)}
      {s.working.length > 0 && (<><H>What's working</H><P>{s.working.join("; ")}.</P></>)}
      {s.told && (<><H>What you told IDA</H><P>{s.told}</P></>)}
      {s.consultant.length > 0 && (<><H>Consultant work asked for</H><P>{s.consultant.join("; ")}. A quote comes first; nothing is billed without your yes.</P></>)}
      {s.watchOnly && <P muted>On Watch: the interview, where you are and the goal only.</P>}
      <div className="mt-3"><button type="button" className={BTN} style={{ borderColor: LINE, background: "#fff", color: INK }} onClick={() => onWork(s.piece)} data-binder-work={s.piece}>{HOME_WORDS.workHere}</button></div>
    </>
  );
}

function Page({ doc, s, busy, onApprove, onChange, onWork, onSection }: { doc: PlanDocument; s: DocSection; busy: boolean; onApprove: () => void; onChange: () => void; onWork: (piece: Piece | null) => void; onSection: (key: string) => void }) {
  if (s.kind === "summary") {
    return (
      <>
        <h2 className="m-0 text-[19px] font-semibold" style={{ color: INK }} data-binder-title>{doc.title}</h2>
        <div className="mt-0.5 text-[12.5px]" style={{ color: MUTED }} data-binder-status>{[doc.business, doc.status].filter(Boolean).join(" · ")}</div>
        <H>Where you stand</H>
        {s.stand.length ? (
          <div data-binder-stand>
            <P><b>{s.stand[0]}</b></P>
            {s.stand.slice(1).map((l) => <P key={l}>{l}</P>)}
          </div>
        ) : <P muted>{s.standEmpty}</P>}
        <H>Your {doc.year} goals</H>
        {s.goals.length ? (
          <div className="mt-1.5 grid max-w-[640px] gap-2.5 min-[641px]:grid-cols-3" data-binder-goals>
            {s.goals.map((g) => (
              <div key={g.piece} className="rounded-[10px] border px-2.5 py-2 text-[12.5px]" style={{ borderColor: LINE, color: MUTED, borderTop: `3px solid ${PIECE_COLOR[g.piece]}` }}>
                {g.big && <b className="block text-[16px]" style={{ color: INK }}>{g.big}</b>}{g.label}
              </div>
            ))}
          </div>
        ) : <P muted>{s.goalsEmpty}</P>}
        <H>Three priorities</H>
        {s.priorities.length ? (
          <ol className="m-0 mt-1 flex max-w-[66ch] list-decimal flex-col gap-1 pl-5 text-[13.5px]" style={{ color: INK }} data-binder-priorities>
            {s.priorities.map((p, i) => <li key={i}><b>{p.name}:</b> {p.words} <button type="button" className="underline" style={{ color: MUTED }} onClick={() => onSection(p.section)}>({doc.sections.find((x) => x.key === p.section)?.label || "Where you stand"} section)</button></li>)}
          </ol>
        ) : <P muted>{s.prioritiesEmpty}</P>}
        <div className="mt-4 flex flex-wrap gap-2" data-binder-actions>
          {doc.canApprove && <button type="button" className={BTN} style={{ borderColor: INK, background: INK, color: "#fff" }} disabled={busy} onClick={onApprove} data-binder-approve>{HOME_WORDS.approve}</button>}
          <button type="button" className={BTN} style={{ borderColor: LINE, background: "#fff", color: INK }} onClick={onChange} data-binder-change>{HOME_WORDS.change}</button>
          <button type="button" className={BTN} style={{ borderColor: LINE, background: "#fff", color: INK }} onClick={() => savePdf(makePdf(documentBlocks(doc), { title: doc.title, footer: [doc.title, doc.business].filter(Boolean).join(" · ") }), documentFileName(doc))} data-binder-download>{HOME_WORDS.download}</button>
        </div>
        {!doc.planId && <P muted>The plan is written from your interviews and your own data. Press Work on it with IDA to start.</P>}
      </>
    );
  }
  const head = (
    <>
      <h2 className="m-0 text-[19px] font-semibold" style={{ color: INK }}>{s.label}</h2>
      {"meta" in s && s.meta ? <div className="mt-0.5 text-[12.5px]" style={{ color: MUTED }}>{s.meta}</div> : null}
    </>
  );
  if (s.kind === "stand") {
    return (
      <>
        {head}
        {s.empty && <P muted>{s.empty}</P>}
        {s.summary && <P>{s.summary}</P>}
        {s.needs.length > 0 && (<><H>Needs improving</H><Items items={s.needs.map((f) => <><b>{f.title}.</b> {f.words}</>)} /></>)}
        {s.well.length > 0 && (<><H>Going well</H><Items items={s.well.map((f) => <><b>{f.title}.</b> {f.words}</>)} /></>)}
        {(s.counts.needs > s.needs.length || s.counts.well > s.well.length) && <P muted>The rest is in each strategy's section and in the full report.</P>}
      </>
    );
  }
  if (s.kind === "strategy") return <>{head}<Strategy s={s} onWork={onWork} /></>;
  if (s.kind === "months") {
    return (
      <>
        {head}
        {s.empty ? <P muted>{s.empty}</P> : (
          <>
            {(s.every || []).map((l) => <P key={l}><b>{l}</b></P>)}
            <div className="mt-2 flex max-w-[66ch] flex-col gap-2" data-binder-months>
              {s.months.map((m) => (
                <div key={m.month} className="border-t pt-1.5 text-[13px]" style={{ borderColor: LINE, color: INK }}>
                  <b>{m.month}</b>
                  {m.lines.map((l, i) => <div key={i} style={{ color: MUTED }}>{l}</div>)}
                </div>
              ))}
            </div>
          </>
        )}
      </>
    );
  }
  return (
    <>
      {head}
      <P muted>{s.rule}</P>
      {s.empty && <P muted>{s.empty}</P>}
      {s.tracks.map((t) => (
        <div key={t.piece} data-binder-track={t.piece}>
          <H>{t.short}: day {t.day} of each month</H>
          <Items items={[...t.rows.map((r) => <>{trackLine(r)}</>), ...t.changes.map((c) => <>{changeWords(c)}</>)]} />
          {t.waiting > 0 && <P muted>{t.waiting} {t.waiting === 1 ? "change waits" : "changes wait"} for your yes. <button type="button" className="underline" onClick={() => onWork(t.piece)}>{HOME_WORDS.workHere}</button></P>}
        </div>
      ))}
      {s.decisions.length > 0 && (<><H>Your decisions</H><Items items={s.decisions.map((d) => <>{d.words}</>)} /></>)}
    </>
  );
}

export function PlanBinder({ doc, section, onSection, busy = false, onApprove, onChange, onWork }: {
  doc: PlanDocument;
  /** The open section's key (the address remembers it). */
  section: string | null;
  onSection: (key: string) => void;
  busy?: boolean;
  onApprove: () => void;
  onChange: () => void;
  /** Work on it with IDA, on one strategy (null: wherever the plan is). */
  onWork: (piece: Piece | null) => void;
}) {
  const cur = doc.sections.find((s) => s.key === section) || doc.sections[0];
  return (
    <div className="grid items-start gap-5 min-[641px]:grid-cols-[170px_minmax(0,1fr)]" data-plan-binder data-tour="sbp-binder">
      <div role="tablist" aria-label={HOME_WORDS.sections} aria-orientation="vertical" className="flex gap-0.5 overflow-x-auto min-[641px]:sticky min-[641px]:top-0 min-[641px]:flex-col min-[641px]:overflow-visible" data-binder-tabs data-tour="sbp-binder-tabs">
        {doc.sections.map((s) => {
          const on = s.key === cur.key;
          return (
            <button key={s.key} type="button" role="tab" aria-selected={on} onClick={() => onSection(s.key)} data-binder-tab={s.key}
              className="flex-none whitespace-nowrap rounded-lg px-2.5 py-[7px] text-left text-[13px]" style={on ? { background: TINT, color: INK, fontWeight: 600, boxShadow: `inset 0 0 0 1px ${UV}33` } : { color: MUTED, fontWeight: 500 }}>{s.label}</button>
          );
        })}
      </div>
      <article role="tabpanel" className="min-w-0 rounded-[14px] border bg-white px-5 py-4" style={{ borderColor: LINE }} data-binder-page={cur.key}>
        <Page doc={doc} s={cur} busy={busy} onApprove={onApprove} onChange={onChange} onWork={onWork} onSection={onSection} />
      </article>
    </div>
  );
}

export default PlanBinder;
