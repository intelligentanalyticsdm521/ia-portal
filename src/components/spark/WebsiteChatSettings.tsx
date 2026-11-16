// WebsiteChatSettings - "Ask your business", Phase 1: the Website chat card's settings for one
// website (SPARK > Leads > Lead sources > Inbound > Website chat). Approved mockup
// walks/MOCKUP_ASK_YOUR_BUSINESS_2026-11-15.html (A1, A2); scope SCOPE_ASK_YOUR_BUSINESS_2026-11-15.
//
// In the mockup's order, under the website's own row (switch, paste line: unchanged):
//   Look (your white label)   name, icon, color, greeting, where on the screen, pages, Powered by
//                             IDA AI (always shown, no switch on any plan)
//   How your chat replies     IDA Intake or IDA Basic for websites (Phase 2, 16 Nov 2026): the second
//                             is picked only on a plan that has it (the catalog key
//                             spark_website_chat_answers, SPARK Pro and up); a Standard business sees it
//                             locked (mockup A2)
//   Your button and wording   Call / Book / My own button, and the line above it
//   IDA Intake                what visitors can pick: the website's OWN products and services, read
//                             from the site at publish (Brandon 15 Nov: "Their website has all of
//                             their information"); hide or rename only, never typed in
//   IDA Basic for websites    Your answers (add, edit, remove: saved at once, their own routes), Answer
//                             from my website, Never quote a price, after how many answers it goes back
//                             to IDA Intake (3, 5, 10, No limit), this month's usage. Below Pro: greyed
//                             behind the plan lock card (FeatureLocked, SPARK coral), as in Phase 1
//   Cancel / Save             PUT /api/v1/chat/sites/:siteId
// and the live preview beside it: the website's own widget file in a frame (preview mode), so it
// cannot show anything the website would not.
//
// "Business", never "tenant"; no em dashes; American spelling.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMsal } from "@azure/msal-react";
import { Lock } from "lucide-react";
import { useSparkApi } from "../../hooks/useSparkApi";
import { useBrandKit } from "../../brand/BrandKitProvider";
import { useActiveAccount } from "../../auth/useAccessToken";
import { useClientTenantIdOverride } from "../../lib/clientTenantContext";
import { uploadBrandAsset } from "../../lib/mediaUploadTransport";
import { SPARK_API_BASE } from "../../lib/sparkApi";
import FeatureLocked from "../FeatureLocked";
import { PRODUCT_COLORS } from "../../config/productTheme";
import {
  cardStateFrom, savePayload, cardProblem, previewConfig, previewDocument, topicsShown,
  DEFAULT_WORDING, OTHER_LABEL, OTHER_ANSWER, QUESTION_LIMITS,
  type CardState, type ChatLookColumns, type IntakeTopic, type NameMode, type IconMode, type Position, type PageRule, type CtaKind,
  type ChatAnswer, type QuestionLimit,
} from "../../lib/websiteChat";

export interface WebsiteChatSite extends ChatLookColumns {
  site_id: string;
  kind?: "arion_site" | "chat_property";
  label?: string | null;
  domain: string | null;
}

export interface WebsiteChatMeta {
  business_name: string | null;
  phone?: string | null;
  hours_line?: string | null;
  ack_preview?: string | null;
  default_wording?: string | null;
  /** IDA Basic for websites on this plan (LUMEN GET /chat/sites meta.basic). */
  basic?: { state: "allowed" | "refused" | "undecided"; needs?: string | null; usage_percent?: number | null; default_limit?: number } | null;
}

/** "From: Service Area": a page of the website, for one of Your answers. */
interface SitePage { url: string; title: string }

const LIMIT_WORDS: Record<QuestionLimit, string> = { 3: "3", 5: "5", 10: "10", 0: "No limit" };

const SPARK = PRODUCT_COLORS.spark;

function Radio<T extends string>({ name, value, current, onPick, children }: { name: string; value: T; current: T; onPick: (v: T) => void; children: React.ReactNode }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 hover:border-slate-300">
      <input type="radio" name={name} value={value} checked={current === value} onChange={() => onPick(value)} className="h-3.5 w-3.5" />
      {children}
    </label>
  );
}

function Field({ title, help, children }: { title: React.ReactNode; help?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="border-t border-slate-100 py-2.5 first:border-t-0">
      <div className="text-xs font-semibold text-slate-900">{title}</div>
      {children && <div className="mt-1.5 flex flex-wrap items-center gap-2">{children}</div>}
      {help && <div className="mt-1 text-[11px] text-slate-500">{help}</div>}
    </div>
  );
}

function Box({ title, note, pro, tour, children }: { title: string; note?: string; pro?: boolean; tour?: string; children: React.ReactNode }) {
  return (
    <div className="mt-2.5 rounded-lg border border-slate-200 bg-white px-3 pb-2 pt-1" data-tour={tour}>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 py-2">
        <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
        {pro && <span className="rounded-full px-2 py-0.5 text-[10px] font-bold" style={{ background: `${SPARK}1A`, color: SPARK }}>SPARK PRO</span>}
        {note && <span className="text-[11px] text-slate-500">{note}</span>}
      </div>
      {children}
    </div>
  );
}

export function WebsiteChatSettings({ site, meta, onSaved }: { site: WebsiteChatSite; meta: WebsiteChatMeta | null; onSaved?: (row: Partial<WebsiteChatSite>) => void }) {
  const { get, put, post, del } = useSparkApi();
  const { kit } = useBrandKit();
  const { instance } = useMsal();
  const account = useActiveAccount();
  const tenantOverride = useClientTenantIdOverride();
  const businessName = meta?.business_name || "";
  const phone = meta?.phone || null;
  const hosted = site.kind !== "chat_property";

  const start = useMemo(() => cardStateFrom(site, { phone }), [site, phone]);
  const [s, setS] = useState<CardState>(start);
  const [topics, setTopics] = useState<IntakeTopic[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; words: string } | null>(null);
  const [newPage, setNewPage] = useState("");
  const [pickColor, setPickColor] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pvOpen, setPvOpen] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const set = (patch: Partial<CardState>) => { setMessage(null); setS((x) => ({ ...x, ...patch })); };
  // IDA Basic for websites: may this business pick it? Refused = the plan lock (Standard); a plan we
  // could not read lets the owner set it up (every answer asks the plan again on the website).
  const basicState = meta?.basic?.state || "undecided";
  const basicLocked = basicState === "refused";
  const [answers, setAnswers] = useState<ChatAnswer[] | null>(null);
  const [pages, setPages] = useState<SitePage[]>([]);
  const [draft, setDraft] = useState<{ id: number | null; question: string; answer: string; link: string } | null>(null);
  const [answerBusy, setAnswerBusy] = useState(false);
  const [answerMsg, setAnswerMsg] = useState<string | null>(null);

  useEffect(() => { setS(start); }, [start]);

  // The topics found on the website (read from the site at publish).
  useEffect(() => {
    let live = true;
    get<{ data: IntakeTopic[] }>(`/api/v1/chat/sites/${site.site_id}/intake`)
      .then((r) => { if (live) setTopics(r?.data || []); })
      .catch(() => { if (live) setTopics([]); });
    return () => { live = false; };
  }, [get, site.site_id]);

  // Your answers and the website's pages (the link a row points at). Read for every plan: a Standard
  // business sees its rows greyed behind the plan lock.
  useEffect(() => {
    let live = true;
    get<{ data: ChatAnswer[] }>(`/api/v1/chat/sites/${site.site_id}/answers`)
      .then((r) => { if (live) setAnswers(r?.data || []); })
      .catch(() => { if (live) setAnswers([]); });
    get<{ data: SitePage[] }>(`/api/v1/chat/sites/${site.site_id}/pages`)
      .then((r) => { if (live) setPages(r?.data || []); })
      .catch(() => { /* no pages to offer: no link, or the visitor gets the answer alone */ });
    return () => { live = false; };
  }, [get, site.site_id]);

  // Book: the business's own booking pages, when it has any (the link can always be typed).
  const [bookingUrl, setBookingUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    get<{ data: { pages: Array<{ url?: string | null }> } }>("/api/v1/deals/booking-pages")
      .then((r) => { const u = r?.data?.pages?.find((p) => p?.url)?.url || null; if (live) setBookingUrl(u); })
      .catch(() => { /* no booking pages to offer: the link is typed */ });
    return () => { live = false; };
  }, [get]);

  const swatches = useMemo(() => {
    const c = kit?.colours || ({} as Record<string, string>);
    return [...new Set([c.primary, c.secondary, c.accent].filter((x): x is string => !!x && /^#[0-9a-f]{6}$/i.test(x)).map((x) => x.toUpperCase()))];
  }, [kit]);
  const brand = useMemo(() => ({ color: swatches[0] || null, logo_url: kit?.logo_url || null }), [swatches, kit]);
  const chosenColor = s.color || swatches[0] || null;

  const shownTopics = useMemo(() => topicsShown(topics || [], s, businessName), [topics, s, businessName]);
  const config = useMemo(() => previewConfig(s, {
    businessName, brand, phone, domain: site.domain, hoursLine: meta?.hours_line || null, ack: meta?.ack_preview || null, topics: topics || [],
    answers: answers || [],
  }), [s, businessName, brand, phone, site.domain, meta, topics, answers]);

  // The preview: the frame is written once; each change re-draws the bubble inside it.
  const srcDoc = useMemo(() => previewDocument(SPARK_API_BASE, config, true, businessName), [businessName]); // eslint-disable-line react-hooks/exhaustive-deps
  const redraw = useCallback(() => {
    const w = frameRef.current?.contentWindow as (Window & { IA_CHAT_PREVIEW_RENDER?: (c: unknown, o: { open: boolean }) => void }) | null | undefined;
    if (w && typeof w.IA_CHAT_PREVIEW_RENDER === "function") w.IA_CHAT_PREVIEW_RENDER(config, { open: pvOpen });
  }, [config, pvOpen]);
  useEffect(() => { redraw(); }, [redraw]);

  const problem = cardProblem(s);
  const dirty = JSON.stringify(savePayload(s)) !== JSON.stringify(savePayload(start)) || !site.reply_mode;

  async function save() {
    if (problem) { setMessage({ ok: false, words: problem }); return; }
    setBusy(true);
    setMessage(null);
    try {
      const body = savePayload(s);
      await put(`/api/v1/chat/sites/${site.site_id}`, body);
      onSaved?.({
        greeting: body.greeting, name_mode: body.name_mode, custom_name: body.custom_name, icon_mode: body.icon_mode, mark_url: body.mark_url,
        color: body.color, position: body.position, page_rule: body.page_rule, page_list_json: JSON.stringify(body.page_list),
        reply_mode: body.reply_mode, cta_kind: body.cta_kind, cta_label: body.cta_label, cta_url: body.cta_url, cta_wording: body.cta_wording,
        intake_topics_json: JSON.stringify(body.intake_topics),
        answer_from_site: body.answer_from_site, no_prices: body.no_prices, question_limit: body.question_limit,
      });
      setMessage({ ok: true, words: "Saved. Your website shows it on the next page load." });
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      const m = /"message":"([^"]+)"/.exec(raw);
      setMessage({ ok: false, words: m ? m[1] : "Your chat settings could not be saved just now. Try again in a minute." });
    } finally {
      setBusy(false);
    }
  }

  /** Your answers: add or change one (saved at once), or remove one. */
  async function saveAnswer() {
    if (!draft) return;
    const page = pages.find((p) => p.url === draft.link) || null;
    const body = { question: draft.question, answer: draft.answer, link_url: page ? page.url : null, link_title: page ? page.title : null };
    setAnswerBusy(true);
    setAnswerMsg(null);
    try {
      if (draft.id == null) {
        const r = await post<{ data: ChatAnswer }>(`/api/v1/chat/sites/${site.site_id}/answers`, body);
        setAnswers((list) => [...(list || []), r.data]);
      } else {
        const r = await put<{ data: ChatAnswer }>(`/api/v1/chat/sites/${site.site_id}/answers/${draft.id}`, body);
        setAnswers((list) => (list || []).map((a) => (a.id === draft.id ? r.data : a)));
      }
      setDraft(null);
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      const m = /"message":"([^"]+)"/.exec(raw);
      setAnswerMsg(m ? m[1] : "Your answer could not be saved just now. Try again in a minute.");
    } finally {
      setAnswerBusy(false);
    }
  }

  async function removeAnswer(id: number) {
    setAnswerBusy(true);
    setAnswerMsg(null);
    try {
      await del(`/api/v1/chat/sites/${site.site_id}/answers/${id}`);
      setAnswers((list) => (list || []).filter((a) => a.id !== id));
    } catch {
      setAnswerMsg("That answer could not be removed just now.");
    } finally {
      setAnswerBusy(false);
    }
  }

  async function uploadMark(file: File | undefined) {
    if (!file || !account) return;
    setUploading(true);
    try {
      const up = await uploadBrandAsset(instance, account, { file, tags: "chat mark" }, tenantOverride);
      if (up.url) set({ markUrl: up.url, iconMode: "mark" });
    } catch (e) {
      setMessage({ ok: false, words: e instanceof Error ? e.message : "Your mark could not be uploaded." });
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function addPage() {
    const p = newPage.trim().replace(/^https?:\/\/[^/]+/i, "");
    if (!p) return;
    const path = p.startsWith("/") ? p : `/${p}`;
    if (!s.pages.includes(path)) set({ pages: [...s.pages, path] });
    setNewPage("");
  }

  const ask = `Ask ${businessName || "your business"}`;
  const nm = `nm-${site.site_id}`;

  return (
    <div className="mt-2 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_300px]" data-website-chat-settings={site.site_id}>
      <div className="min-w-0">
        {/* ── Look ─────────────────────────────────────────────────── */}
        <Box title="Look (your white label)" note="Every plan with website chat" tour="chat-look">
          <Field title="Name on the bubble" help="The header of the open chat shows the same name. With just a ?, the header shows your business name.">
            <Radio name={nm} value={"ask" as NameMode} current={s.nameMode} onPick={(v) => set({ nameMode: v })}>{ask}</Radio>
            <Radio name={nm} value={"custom" as NameMode} current={s.nameMode} onPick={(v) => set({ nameMode: v })}>A name I choose</Radio>
            <Radio name={nm} value={"q" as NameMode} current={s.nameMode} onPick={(v) => set({ nameMode: v })}>Just a ?</Radio>
            {s.nameMode === "custom" && (
              <input
                value={s.customName} maxLength={60} onChange={(e) => set({ customName: e.target.value })}
                placeholder="For example: Ask our snow team" aria-label="Your own name for the chat"
                className="w-full max-w-[280px] rounded border border-slate-300 px-2 py-1.5 text-sm"
              />
            )}
          </Field>

          <Field
            title="Icon"
            help={<>Your mark is a small square picture, like a snowflake or your initials. My Brand has no place for one yet, so you upload it here:{" "}
              <button type="button" className="font-semibold text-slate-700 underline" onClick={() => fileRef.current?.click()} disabled={uploading}>
                {uploading ? "Uploading..." : "Upload a mark"}
              </button>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => uploadMark(e.target.files?.[0])} aria-label="Upload a mark" />
            </>}
          >
            <Radio name={`ic-${site.site_id}`} value={"logo" as IconMode} current={s.iconMode} onPick={(v) => set({ iconMode: v })}>My logo (from My Brand)</Radio>
            <Radio name={`ic-${site.site_id}`} value={"mark" as IconMode} current={s.iconMode} onPick={(v) => set({ iconMode: v })}>My mark</Radio>
            <Radio name={`ic-${site.site_id}`} value={"q" as IconMode} current={s.iconMode} onPick={(v) => set({ iconMode: v })}>A ?</Radio>
            {s.iconMode === "mark" && s.markUrl && <img src={s.markUrl} alt="Your mark" className="h-7 w-7 rounded-full object-cover ring-1 ring-slate-200" />}
          </Field>

          <Field title="Color" help="The words on the bubble turn dark on a light color so they stay readable.">
            {swatches.map((c, i) => (
              <button
                key={c} type="button" onClick={() => set({ color: i === 0 ? null : c })}
                aria-label={`${c}, from My Brand`} aria-pressed={chosenColor === c}
                className={`h-7 w-7 rounded-full ring-offset-2 ${chosenColor === c ? "ring-2 ring-slate-900" : "ring-1 ring-slate-300"}`}
                style={{ background: c }}
              />
            ))}
            <span className="text-[11px] text-slate-500">{swatches.length ? "From My Brand." : "My Brand has no colors yet."}</span>
            <button type="button" className="text-[11px] font-semibold text-slate-700 underline" onClick={() => setPickColor((x) => !x)}>Pick another color</button>
            {pickColor && (
              <input type="color" value={chosenColor || "#0F172A"} onChange={(e) => set({ color: e.target.value.toUpperCase() })} aria-label="Pick another color" className="h-7 w-10 cursor-pointer rounded border border-slate-300" />
            )}
          </Field>

          <Field title="Greeting" help="The first thing a visitor reads.">
            <textarea
              value={s.greeting} maxLength={400} rows={2} onChange={(e) => set({ greeting: e.target.value })}
              placeholder="Hi! What do you need?" aria-label="Greeting"
              className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm"
            />
          </Field>

          <Field title="Where on the screen">
            <Radio name={`ps-${site.site_id}`} value={"right" as Position} current={s.position} onPick={(v) => set({ position: v })}>Bottom right</Radio>
            <Radio name={`ps-${site.site_id}`} value={"left" as Position} current={s.position} onPick={(v) => set({ position: v })}>Bottom left</Radio>
          </Field>

          <Field title="Pages it shows on">
            <Radio name={`pg-${site.site_id}`} value={"all" as PageRule} current={s.pageRule} onPick={(v) => set({ pageRule: v })}>Every page</Radio>
            <Radio name={`pg-${site.site_id}`} value={"only" as PageRule} current={s.pageRule} onPick={(v) => set({ pageRule: v })}>Only these pages</Radio>
            <Radio name={`pg-${site.site_id}`} value={"except" as PageRule} current={s.pageRule} onPick={(v) => set({ pageRule: v })}>Every page except these</Radio>
            {s.pageRule !== "all" && (
              <div className="flex w-full flex-wrap items-center gap-2">
                {s.pages.map((p) => (
                  <span key={p} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs">
                    {p}
                    <button type="button" className="text-[11px] font-semibold text-rose-700 underline" aria-label={`Remove ${p}`} onClick={() => set({ pages: s.pages.filter((x) => x !== p) })}>Remove</button>
                  </span>
                ))}
                <input
                  value={newPage} onChange={(e) => setNewPage(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addPage(); } }}
                  placeholder="/page-address/" aria-label="Add a page" className="w-[150px] rounded border border-slate-300 px-2 py-1 text-xs"
                />
                <button type="button" onClick={addPage} className="rounded border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700">Add page</button>
              </div>
            )}
          </Field>

          <div className="flex items-start justify-between gap-3 border-t border-slate-100 py-2.5">
            <div>
              <div className="text-xs font-semibold text-slate-900">Powered by IDA AI</div>
              <div className="mt-1 text-[11px] text-slate-500">The small line at the bottom of your chat. It shows on every chat, on every plan, and cannot be turned off.</div>
            </div>
            <span className="whitespace-nowrap text-[11px] text-slate-500">Always shown</span>
          </div>
        </Box>

        {/* ── How your chat replies ───────────────────────────────── */}
        <Box title="How your chat replies" note="You pick one" tour="chat-replies">
          <div className="grid grid-cols-1 gap-2 py-2.5 sm:grid-cols-2">
            <label className={`flex cursor-pointer flex-col gap-1 rounded-lg bg-white p-2.5 text-xs text-slate-700 ${s.replyMode === "intake" || basicLocked ? "border-2 border-slate-900" : "border border-slate-200"}`}>
              <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-900">
                <input type="radio" name={`md-${site.site_id}`} checked={s.replyMode === "intake" || basicLocked} onChange={() => set({ replyMode: "intake" })} className="h-3.5 w-3.5" /> IDA Intake
                <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold text-slate-600">EVERY PLAN WITH CHAT</span>
              </span>
              <span>Visitors pick or type what they need. Your chat answers with your own short line and your button. No AI, 0 usage.</span>
              <span className="text-[11px] italic text-slate-500">&ldquo;I need {shownTopics.find((t) => !t.hidden)?.label?.toLowerCase() || "help"}&rdquo; &rarr; &ldquo;{shownTopics.find((t) => !t.hidden)?.answer || "Great, we do that."}&rdquo; [{s.ctaLabel.trim() || (s.ctaKind === "call" ? "Call" : "Your button")}]</span>
            </label>
            {basicLocked ? (
              <div aria-disabled="true" className="flex flex-col gap-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-2.5 text-xs text-slate-500">
                <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-600">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" /> IDA Basic for websites
                  <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold" style={{ background: `${SPARK}1A`, color: SPARK }}>SPARK PRO</span>
                </span>
                <span>Answers typed questions from your answers and your pages. Pro and up · uses your AI usage.</span>
              </div>
            ) : (
              <label className={`flex cursor-pointer flex-col gap-1 rounded-lg bg-white p-2.5 text-xs text-slate-700 ${s.replyMode === "basic" ? "border-2 border-slate-900" : "border border-slate-200"}`}>
                <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <input type="radio" name={`md-${site.site_id}`} checked={s.replyMode === "basic"} onChange={() => set({ replyMode: "basic" })} className="h-3.5 w-3.5" /> IDA Basic for websites
                  <span className="rounded-full px-1.5 py-0.5 text-[9px] font-bold" style={{ background: `${SPARK}1A`, color: SPARK }}>SPARK PRO</span>
                </span>
                <span>Your buttons still come first (no usage). Typed questions get answers from Your answers and your own pages, with a link to the right page. Pro and up · 1 unit of AI usage per answer.</span>
                {answers && answers[0] && (
                  <span className="text-[11px] italic text-slate-500">&ldquo;{answers[0].question}&rdquo; &rarr; &ldquo;{answers[0].answer}&rdquo;{answers[0].link ? ` From: ${answers[0].link.title || answers[0].link.url}` : ""}</span>
                )}
              </label>
            )}
          </div>
          <div className="pb-2 text-[11px] text-slate-500">IDA Basic for websites goes back to IDA Intake by itself after your question limit, and when your AI usage runs out. Your chat never stops.</div>
        </Box>

        {/* ── Your button and wording ─────────────────────────────── */}
        <Box title="Your button and wording" note="Both modes" tour="chat-button">
          <Field title="Your button" help="A phone number always shows as a second button when your profile has one.">
            <Radio name={`ct-${site.site_id}`} value={"call" as CtaKind} current={s.ctaKind} onPick={(v) => set({ ctaKind: v })}>Call</Radio>
            <Radio name={`ct-${site.site_id}`} value={"book" as CtaKind} current={s.ctaKind} onPick={(v) => set({ ctaKind: v, ctaUrl: s.ctaUrl || bookingUrl || "" })}>Book</Radio>
            <Radio name={`ct-${site.site_id}`} value={"custom" as CtaKind} current={s.ctaKind} onPick={(v) => set({ ctaKind: v })}>My own button</Radio>
            <div className="flex w-full flex-wrap gap-x-2 text-xs text-slate-700">
              <span>Call uses your phone from your profile: <b>{phone || "none yet (Settings > Business)"}</b></span>
              <span>· Book opens your booking page</span>
            </div>
            {s.ctaKind === "custom" && (
              <div className="flex w-full flex-wrap gap-2">
                <input value={s.ctaLabel} maxLength={60} onChange={(e) => set({ ctaLabel: e.target.value })} placeholder="Get a free quote" aria-label="Your own button words" className="w-[220px] rounded border border-slate-300 px-2 py-1.5 text-sm" />
                <input value={s.ctaUrl} maxLength={1000} onChange={(e) => set({ ctaUrl: e.target.value })} placeholder="/contact/" aria-label="Your own button link" className="w-[200px] rounded border border-slate-300 px-2 py-1.5 text-sm" />
              </div>
            )}
            {s.ctaKind === "book" && (
              <input value={s.ctaUrl} maxLength={1000} onChange={(e) => set({ ctaUrl: e.target.value })} placeholder="https://your booking page" aria-label="Your booking page link" className="w-full max-w-[360px] rounded border border-slate-300 px-2 py-1.5 text-sm" />
            )}
          </Field>
          <Field
            title="Your wording"
            help={<>The line above your button whenever the chat hands off: in IDA Intake, after your question limit, and when your AI usage runs out. A new business starts with <b>{meta?.default_wording || DEFAULT_WORDING}</b></>}
          >
            <input value={s.wording} maxLength={200} onChange={(e) => set({ wording: e.target.value })} aria-label="Your wording above the button" className="w-full max-w-[360px] rounded border border-slate-300 px-2 py-1.5 text-sm" />
          </Field>
        </Box>

        {/* ── IDA Intake: what visitors can pick ──────────────────── */}
        <Box title="IDA Intake: what visitors can pick" note="Every plan with website chat" tour="chat-intake">
          <div className="py-2.5 text-[11px] text-slate-500">
            Each topic is a button in your chat. They come from your own website: the products and services in its menu (grouped the way your menu groups them) or on its Services or Products page, read every time you publish. With two or more groups, visitors pick a group first, then a service. A visitor who types instead is matched to a topic by its words; no match gets your wording and button, and the message lands in your inbox.
          </div>
          {topics === null ? (
            <div className="pb-2 text-xs text-slate-500">Reading your website...</div>
          ) : shownTopics.length === 0 ? (
            <div className="mb-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
              {hosted
                ? "No products or services found yet. Publish your website in Website Studio and they appear here. Until then, visitors type what they need and get your wording and button."
                : "Topics come from a website we host. On this website, visitors type what they need and get your wording and button."}
            </div>
          ) : (
            <ul className="space-y-1.5 pb-2">
              {shownTopics.map((t, i) => (
                <li key={t.key} className="list-none">
                {t.group && t.group !== shownTopics[i - 1]?.group && (
                  <div className="mb-1 mt-2 text-[11px] font-bold uppercase tracking-wide text-slate-500" data-intake-group>{t.group}</div>
                )}
                <div className={`rounded-lg border border-slate-200 px-2.5 py-2 ${t.hidden ? "bg-slate-50 opacity-60" : "bg-white"}`}>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={s.topics[t.key]?.label ?? t.found} maxLength={120} aria-label={`Name for ${t.found}`}
                      onChange={(e) => set({ topics: { ...s.topics, [t.key]: { ...s.topics[t.key], label: e.target.value === t.found ? undefined : e.target.value } } })}
                      className="min-w-0 flex-1 rounded border border-slate-300 px-2 py-1 text-sm"
                    />
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                      <input
                        type="checkbox" checked={!t.hidden} aria-label={`Show ${t.found}`}
                        onChange={(e) => set({ topics: { ...s.topics, [t.key]: { ...s.topics[t.key], hidden: e.target.checked ? undefined : true } } })}
                      />
                      Show
                    </label>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {t.answer}
                    {t.page && <> Then a button: <b className="text-slate-700">{t.page.label}</b></>}
                  </div>
                </div>
                </li>
              ))}
              <li className="rounded-lg border border-dashed border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-500">
                <b className="text-slate-700">{OTHER_LABEL}</b>: {OTHER_ANSWER}
              </li>
            </ul>
          )}
          <div className="pb-2 text-[11px] text-slate-500">Every short line is followed by your wording and your button. If you have a live chat workflow, it keeps running exactly as you built it.</div>
        </Box>

        {/* ── IDA Basic for websites ──────────────────────────────── */}
        {!basicLocked ? (
          <Box title="IDA Basic for websites" note="Pro and up · uses your AI usage" pro tour="chat-basic">
            {s.replyMode !== "basic" && (
              <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600" data-basic-off>
                Off. Your chat uses IDA Intake. Pick IDA Basic for websites above to answer typed questions.
              </div>
            )}
            <Field title="Your answers" help="Questions your visitors ask, in your own words. These are used first, word for word, and use no AI usage. Each one is saved as soon as you add, change or remove it.">
              <div className="w-full space-y-1.5" data-your-answers>
                {answers === null ? (
                  <div className="text-xs text-slate-500">Reading your answers...</div>
                ) : answers.length === 0 && !draft ? (
                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">No answers yet. Add the questions your visitors ask most.</div>
                ) : null}
                {(answers || []).map((a) => (draft && draft.id === a.id ? null : (
                  <div key={a.id} className="rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                    <div className="text-sm font-semibold text-slate-900">{a.question}</div>
                    <div className="mt-0.5 text-xs text-slate-700">{a.answer}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                      <span>{a.link ? <>Link: <b className="text-slate-700">{a.link.title || a.link.url}</b></> : "No link"}</span>
                      <button type="button" className="font-semibold text-slate-700 underline" disabled={answerBusy} onClick={() => setDraft({ id: a.id, question: a.question, answer: a.answer, link: a.link?.url || "" })}>Edit</button>
                      <button type="button" className="font-semibold text-rose-700 underline" disabled={answerBusy} aria-label={`Remove ${a.question}`} onClick={() => removeAnswer(a.id)}>Remove</button>
                    </div>
                  </div>
                )))}
                {draft ? (
                  <div className="rounded-lg border border-slate-300 bg-white px-2.5 py-2" data-answer-form>
                    <input value={draft.question} maxLength={300} onChange={(e) => setDraft({ ...draft, question: e.target.value })} placeholder="Do you salt sidewalks too?" aria-label="The question" className="w-full rounded border border-slate-300 px-2 py-1.5 text-sm" />
                    <textarea value={draft.answer} maxLength={1000} rows={2} onChange={(e) => setDraft({ ...draft, answer: e.target.value })} placeholder="Your answer, in your own words" aria-label="Your answer" className="mt-1.5 w-full rounded border border-slate-300 px-2 py-1.5 text-sm" />
                    <label className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-700">
                      Link
                      <select value={draft.link} onChange={(e) => setDraft({ ...draft, link: e.target.value })} aria-label="The page this answer links to" className="rounded border border-slate-300 px-2 py-1 text-xs">
                        <option value="">No link</option>
                        {pages.map((p) => <option key={p.url} value={p.url}>{p.title}</option>)}
                      </select>
                    </label>
                    <div className="mt-2 flex gap-2">
                      <button type="button" onClick={saveAnswer} disabled={answerBusy || !draft.question.trim() || !draft.answer.trim()} className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">{answerBusy ? "Saving..." : draft.id == null ? "Add" : "Save answer"}</button>
                      <button type="button" onClick={() => { setDraft(null); setAnswerMsg(null); }} disabled={answerBusy} className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setDraft({ id: null, question: "", answer: "", link: "" })} className="rounded-lg border border-dashed border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-700">+ Add an answer</button>
                )}
                {answerMsg && <div role="status" className="text-xs text-rose-700">{answerMsg}</div>}
              </div>
            </Field>
            <Field title="Answer from my website" help="IDA reads your own pages and links the visitor to the right one. When your pages do not say, it says so and offers your button. It never makes up a fact.">
              <label className="inline-flex items-center gap-2 text-xs text-slate-800">
                <input type="checkbox" checked={s.answerFromSite} onChange={(e) => set({ answerFromSite: e.target.checked })} aria-label="Answer from my website" />
                {s.answerFromSite ? "On" : "Off"}
              </label>
            </Field>
            <Field title="Never quote a price" help="Off: prices only if you wrote them in Your answers or on your pages. On: every price question gets your button instead.">
              <label className="inline-flex items-center gap-2 text-xs text-slate-800">
                <input type="checkbox" checked={s.noPrices} onChange={(e) => set({ noPrices: e.target.checked })} aria-label="Never quote a price" />
                {s.noPrices ? "On" : "Off"}
              </label>
            </Field>
            <Field title="After how many answers, go back to IDA Intake" help={`After that many answers your chat shows your wording and your button, and goes on as IDA Intake: it never stops. Your button also shows any time a visitor asks for a person. A new business starts at ${meta?.basic?.default_limit || 5}.`}>
              {QUESTION_LIMITS.map((v) => (
                <Radio key={v} name={`ql-${site.site_id}`} value={String(v)} current={String(s.questionLimit)} onPick={() => set({ questionLimit: v })}>{LIMIT_WORDS[v]}</Radio>
              ))}
            </Field>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 py-2.5 text-xs">
              <span className="font-semibold text-slate-900">1 unit of AI usage per answer. Buttons and IDA Intake use none.</span>
              {meta?.basic?.usage_percent != null && <span className="text-slate-600" data-usage-percent>{`This month: ${meta.basic.usage_percent}% used`}</span>}
            </div>
            <div className="pb-2 text-[11px] text-slate-500">IDA Basic model only, on your AI usage plan. If your usage runs out, your chat goes back to IDA Intake until the 1st or a boost, and you get the usual usage notice.</div>
          </Box>
        ) : (
        <div className="mt-2.5">
          <FeatureLocked
            compact
            name="IDA Basic for websites"
            requiredPlan="SPARK Pro"
            accent={SPARK}
            description="Your chat answers visitors' typed questions from your own answers and your website, then shows your button. Your chat keeps working as IDA Intake until then."
          >
            <Box title="IDA Basic for websites" note="Pro and up · uses your AI usage" pro>
              <Field title="Your answers" help="Questions your visitors ask, in your own words. These are used first, word for word, and use no AI usage.">
                {(answers || []).slice(0, 2).map((a) => (
                  <div key={a.id} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"><b>{a.question}</b><div>{a.answer}</div></div>
                ))}
              </Field>
              <Field title="Answer from my website" help="IDA reads your own pages and links the visitor to the right one." />
              <Field title="After how many answers, go back to IDA Intake">
                {["3", "5", "10", "No limit"].map((v) => <span key={v} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs">{v}</span>)}
              </Field>
            </Box>
          </FeatureLocked>
        </div>
        )}

        <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2">
          {message && <span role="status" className={`mr-auto text-xs ${message.ok ? "text-emerald-700" : "text-rose-700"}`}>{message.words}</span>}
          <button type="button" onClick={() => { setS(start); setMessage(null); }} disabled={busy} className="rounded border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700">Cancel</button>
          <button type="button" data-tour="chat-save" onClick={save} disabled={busy || !dirty} className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40">
            {busy ? "Saving..." : "Save"}
          </button>
        </div>
      </div>

      {/* ── Live preview ──────────────────────────────────────────── */}
      <aside aria-label="Live preview" data-tour="chat-preview" className="lg:sticky lg:top-3 lg:self-start">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-slate-900">Live preview</h4>
          <div className="flex gap-1.5">
            <Radio name={`pv-${site.site_id}`} value="closed" current={pvOpen ? "open" : "closed"} onPick={() => setPvOpen(false)}>Closed</Radio>
            <Radio name={`pv-${site.site_id}`} value="open" current={pvOpen ? "open" : "closed"} onPick={() => setPvOpen(true)}>Open</Radio>
          </div>
        </div>
        <iframe
          ref={frameRef}
          title={`Live preview of the chat on ${site.label || site.domain || "your website"}`}
          srcDoc={srcDoc}
          onLoad={redraw}
          className="mt-2 h-[600px] w-full rounded-lg border border-slate-200 bg-white"
        />
        <p className="mt-1.5 text-[11px] text-slate-500">The preview is drawn by the same code your website loads, so it cannot show anything the site would not.</p>
      </aside>
    </div>
  );
}

export default WebsiteChatSettings;
