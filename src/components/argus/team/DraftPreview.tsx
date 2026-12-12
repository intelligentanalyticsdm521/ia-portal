// DraftPreview — a draft drawn the way it will look, on the Needs you card and
// in the ARGUS AI chat's draft card (scope SCOPE_DRAFT_PREVIEW_AND_BUILDER_EDIT
// 2026-10-27 §2). One component, chosen by the draft's kind:
//
//   blog    the page at Extra wide (1920) / Desktop (1280) / Tablet (768) /
//           Phone (390), drawn at its true width and shrunk to fit. Until the
//           owner presses "Show the preview" it is drawn here in a plain article
//           style (nothing is called); then the website's own preview, asked for
//           once and kept for the card.
//   social  one mockup per channel the post goes to (Facebook, Instagram,
//           LinkedIn; others a simple card), from our own components: name and
//           avatar, that channel's caption with its "more" cut-off, the picture
//           in its shape, the hashtag count.
//   email   the inbox line, then Desktop / Phone with a dark switch, through
//           the same inbox views Email Studio uses.
//   reply   the reply as the customer sees it, in a bubble.
//
// A field the server does not send yet is simply not drawn (lib/draftPreview.ts
// draftView), so an older row still shows.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BookOpen, ExternalLink, Globe2, Heart, MessageCircle, Moon, Repeat2, Send, Share2, Sun, ThumbsUp, Bookmark } from "lucide-react";
import {
  CHANNEL_NAME, PREVIEW_DEVICES, articleDocument, blogReadHtml, captionFor, cutCaption, deviceScale, emailDocument,
  hashtagCount, mockupChannels, pictureRatio, plainCaption, previewAnswer, type CarouselSlide, type DraftKind, type DraftView, type PreviewAnswer, type PreviewDevice,
} from "../../../lib/draftPreview";
import { inboxPreview } from "../../../design/email/inboxPreview";
import type { MergeSample } from "../../../design/email/mergeTags";
import { apiErrorMessage } from "../../../lib/apiErrorMessage";
import { CarouselStrip, ReelPlayer } from "../../social/SocialMedia";
import { IadmModal } from "../../IadmModal";

export const CLOSE_PREVIEW_WORDS = "A close preview; each network's app draws it slightly differently.";

const tab = (on: boolean) => `rounded-md px-2.5 py-1 text-[11px] font-medium ${on ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`;

function Tabs<K extends string>({ items, value, onChange, label }: { items: Array<{ key: K; label: string }>; value: K; onChange: (k: K) => void; label: string }) {
  return (
    <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="tablist" aria-label={label}>
      {items.map((i) => (
        <button key={i.key} type="button" role="tab" aria-selected={value === i.key} onClick={() => onChange(i.key)} className={tab(value === i.key)}>{i.label}</button>
      ))}
    </div>
  );
}

/** A page drawn at its true width in a frame, shrunk to the box it sits in (as the Design Builder draws its canvas). */
export function ScaledFrame({ width, height = 460, srcDoc, src, title }: { width: number; height?: number; srcDoc?: string; src?: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(640);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setBoxW(el.clientWidth || 640);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = deviceScale(boxW, width);
  const frameH = Math.round(height / scale);
  return (
    <div ref={box} className="w-full overflow-hidden rounded-md bg-slate-200" style={{ height }} data-device-width={width} data-scale={scale.toFixed(3)}>
      <div style={{ width: width * scale, height, margin: "0 auto" }}>
        <iframe
          title={title}
          // Our own drawing gets no scripts at all; the website's preview runs as the website.
          sandbox={src ? "allow-scripts allow-same-origin allow-popups" : ""}
          {...(src ? { src } : { srcDoc })}
          style={{ border: 0, background: "#fff", width, height: frameH, transform: `scale(${scale})`, transformOrigin: "0 0" }}
        />
      </div>
    </div>
  );
}

// ── Blog ────────────────────────────────────────────────────────────────────

function BlogPreview({ view, loadPreview, refreshKey }: { view: DraftView; loadPreview?: (path: string) => Promise<unknown>; refreshKey: number }) {
  const [device, setDevice] = useState<PreviewDevice["key"]>("desktop");
  const [answer, setAnswer] = useState<PreviewAnswer | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  // The whole article in its own window: the card's frame is a window onto a long page (agent output r4, 9 Dec 2026).
  const [reading, setReading] = useState(false);
  const asked = useRef(false);
  const width = PREVIEW_DEVICES.find((d) => d.key === device)!.width;
  const local = useMemo(() => articleDocument({ title: view.title, html: blogReadHtml(view), imageUrl: view.imageUrl }), [view]);

  const ask = async () => {
    if (!loadPreview || !view.previewPath) return;
    asked.current = true;
    setBusy(true);
    setFailed(null);
    try {
      setAnswer(previewAnswer(await loadPreview(view.previewPath)));
    } catch (err) {
      setFailed(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  // A saved edit makes the kept preview old: ask again, but only if it was asked for before.
  useEffect(() => {
    if (refreshKey > 0 && asked.current) void ask();
  }, [refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const real = answer?.kind === "url" ? answer.url : null;
  const drawn = answer?.kind === "html" ? articleDocument({ title: view.title, html: answer.html, imageUrl: view.imageUrl }) : local;
  return (
    <div className="space-y-2" data-draft-preview="blog">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs label="Screen size" value={device} onChange={setDevice} items={PREVIEW_DEVICES.map((d) => ({ key: d.key, label: d.label }))} />
        {view.previewPath && loadPreview && !real && (
          <button type="button" onClick={() => void ask()} disabled={busy} className="rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50" data-show-preview>
            {busy ? "Making the preview…" : answer ? "Try the preview again" : "Show the preview"}
          </button>
        )}
        <button type="button" onClick={() => setReading(true)} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 hover:bg-slate-50" data-read-whole-article><BookOpen className="h-3 w-3" />Read the whole article</button>
        {real && (
          <a href={real} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-violet-700 underline">
            <ExternalLink className="h-3 w-3" />Open it in a new tab
          </a>
        )}
      </div>
      {real ? <ScaledFrame key={`${device}-real`} width={width} src={real} title="Your website's preview of this post" />
        : <ScaledFrame key={`${device}-${drawn.length}`} width={width} srcDoc={drawn} title="This post, drawn in a plain style" />}
      <p className="text-[11px] text-slate-500" data-preview-note>
        {real ? `Your website's own preview, at ${width} pixels wide.`
          : answer?.kind === "html" ? (answer.words || "Drawn here in a plain style: your website's own preview isn't available for this site.")
            : answer?.kind === "none" ? answer.words
              : view.previewPath && loadPreview ? "Drawn here in a plain style. Show the preview to see it in your website's own design."
                : "Drawn here in a plain style."}
      </p>
      {failed && <p className="text-[11px] text-rose-700" role="alert">{failed}</p>}
      {reading && (
        <IadmModal open onClose={() => setReading(false)} product="arion" eyebrow="ARION" size="lg" title={view.title || "The article"} subtitle="The whole article, as your website will show it.">
          <div data-whole-article>
            {real ? <ScaledFrame key="whole-real" width={width} height={Math.round(Math.max(420, (typeof window === "undefined" ? 800 : window.innerHeight) * 0.68))} src={real} title="Your website's preview of this post, in full" />
              : <ScaledFrame key="whole-drawn" width={width} height={Math.round(Math.max(420, (typeof window === "undefined" ? 800 : window.innerHeight) * 0.68))} srcDoc={drawn} title="This post, in full" />}
          </div>
        </IadmModal>
      )}
    </div>
  );
}

// ── Social ──────────────────────────────────────────────────────────────────

export interface MockupBrand { name: string; logoUrl: string | null }

function Avatar({ brand, size = 36, round = true }: { brand: MockupBrand; size?: number; round?: boolean }) {
  const initial = (brand.name.trim()[0] || "?").toUpperCase();
  return brand.logoUrl ? (
    <img src={brand.logoUrl} alt="" className={`flex-shrink-0 object-cover ring-1 ring-slate-200 ${round ? "rounded-full" : "rounded"}`} style={{ width: size, height: size }} />
  ) : (
    <span className={`inline-flex flex-shrink-0 items-center justify-center bg-slate-700 font-semibold text-white ${round ? "rounded-full" : "rounded"}`} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden>{initial}</span>
  );
}

/**
 * A caption, in FULL (agent output r5, 9 Dec 2026, Codex r11: the preview cut the post at "See more", so the owner approved words
 * they had not read). Where the network would cut it, a small marker says so; the rest follows, read before approving.
 */
function Caption({ text, channel, className = "" }: { text: string; channel: string; className?: string }) {
  const c = cutCaption(text, channel);
  return (
    <p className={`whitespace-pre-wrap break-words ${className}`} data-caption={channel}>
      {c.cut ? (
        <>
          {c.shown}
          <span className="mx-1 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-semibold text-slate-500" data-cut-marker>{channel} shows only the words above, then {c.more}</span>
          <span data-after-cut>{text.slice(c.shown.length)}</span>
        </>
      ) : text}
    </p>
  );
}

function Picture({ url, channel, view }: { url: string; channel: string; view: DraftView }) {
  const ratio = pictureRatio(channel, view.imageWidth, view.imageHeight);
  return (
    <div className="w-full overflow-hidden bg-slate-100" style={{ aspectRatio: String(ratio) }} data-picture-ratio={ratio.toFixed(2)}>
      <img src={url} alt="" className="h-full w-full object-cover" loading="lazy" />
    </div>
  );
}

/** A reel, playable (Ask IDA's chat previews, 20 Nov 2026: the Social Hub's own MP4, 9:16). */
function Reel({ url }: { url: string }) {
  return (
    <div className="flex w-full justify-center bg-black" data-mockup-reel>
      <video src={url} controls playsInline muted loop preload="metadata" className="aspect-[9/16] w-full max-w-[280px] bg-black object-contain" aria-label="The reel, 10 seconds, no sound. Press play." />
    </div>
  );
}

/** A carousel, swipeable: each slide as the post shows it, one at a time, with its number (4:5, Instagram's shape). */
export function Slides({ slides, brand }: { slides: CarouselSlide[]; brand: MockupBrand }) {
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => {
    const el = row.current;
    if (!el) return;
    const n = Math.max(0, Math.min(slides.length - 1, i));
    el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
    setAt(n);
  };
  return (
    <div className="relative w-full bg-slate-900" data-mockup-slides={slides.length}>
      <div ref={row} onScroll={(e) => { const el = e.currentTarget; setAt(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); }} className="flex w-full snap-x snap-mandatory overflow-x-auto" style={{ scrollbarWidth: "none" }}>
        {slides.map((sl, i) => (
          <div key={i} className="flex aspect-[4/5] w-full flex-none snap-center flex-col justify-center gap-3 bg-gradient-to-br from-slate-800 to-slate-950 p-6 text-white" data-slide={i + 1}>
            {sl.heading && <p className="text-xl font-extrabold leading-tight">{sl.heading}</p>}
            {sl.body && <p className="text-sm leading-snug text-slate-200">{sl.body}</p>}
            <p className="mt-auto text-[10px] uppercase tracking-wide text-slate-400">{brand.name} · {i + 1} / {slides.length}</p>
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <button type="button" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous slide" className="absolute left-1.5 top-1/2 -translate-y-1/2 rounded-full bg-white/85 px-2 py-0.5 text-sm font-bold text-slate-900 disabled:opacity-0">‹</button>
          <button type="button" onClick={() => go(at + 1)} disabled={at >= slides.length - 1} aria-label="Next slide" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-white/85 px-2 py-0.5 text-sm font-bold text-slate-900 disabled:opacity-0" data-slide-next>›</button>
          <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1" aria-hidden>
            {slides.map((_, i) => <span key={i} className={`h-1.5 w-1.5 rounded-full ${i === at ? "bg-white" : "bg-white/40"}`} />)}
          </div>
        </>
      )}
    </div>
  );
}

/** What the post shows under its words: the reel, the slides, or the picture (null: none of them). */
function Media({ channel, view, brand }: { channel: string; view: DraftView; brand: MockupBrand }) {
  if (view.videoUrl) return <Reel url={view.videoUrl} />;
  // No MP4 yet: the words of each screen, as Social Hub > Drafts shows them.
  if (view.reelScreens?.length) return <div className="flex w-full justify-center bg-black py-2" data-mockup-reel><ReelPlayer videoUrl={null} screens={view.reelScreens} title={view.title} className="max-w-[280px]" /></div>;
  // The slides IDA's render server made (Needs you's row carries their addresses): the real pictures, swipeable.
  if (view.slideUrls?.length) return <CarouselStrip slides={view.slideUrls} title={view.title} />;
  if (view.slides && view.slides.length) return <Slides slides={view.slides} brand={brand} />;
  if (view.imageUrl) return <Picture url={view.imageUrl} channel={channel} view={view} />;
  return null;
}

/** The other files an infographic render made (reel, story, PDF) as plain links under the post. */
function ExtraFiles({ view }: { view: DraftView }) {
  if (!view.extras?.length) return null;
  return (
    <p className="mx-auto mt-2 max-w-[520px] text-center text-xs text-slate-600" data-draft-extras>
      Also made for this post:{" "}
      {view.extras.map((x, i) => <span key={x.name}>{i > 0 ? ", " : ""}<a href={x.url} target="_blank" rel="noreferrer" className="font-semibold text-blue-700 underline">{x.label}</a></span>)}
    </p>
  );
}

export function SocialMockup(props: { channel: string; text: string; view: DraftView; brand: MockupBrand }) {
  return <><SocialMockupBody {...props} /><ExtraFiles view={props.view} /></>;
}

function SocialMockupBody({ channel, text, view, brand }: { channel: string; text: string; view: DraftView; brand: MockupBrand }) {
  const img = view.imageUrl || view.videoUrl || view.reelScreens?.length || view.slideUrls?.length || (view.slides && view.slides.length ? "slides" : null);
  if (channel === "instagram") {
    return (
      <div className="mx-auto max-w-[420px] overflow-hidden rounded-lg border border-slate-200 bg-white text-[13px] text-slate-900" data-mockup="instagram">
        <div className="flex items-center gap-2 px-3 py-2"><Avatar brand={brand} size={30} /><span className="font-semibold">{handle(brand.name)}</span></div>
        {img ? <Media channel="instagram" view={view} brand={brand} /> : <div className="flex aspect-square items-center justify-center bg-slate-100 text-xs text-slate-400">No picture yet: Instagram needs one.</div>}
        <div className="flex items-center gap-3 px-3 pt-2 text-slate-800"><Heart className="h-5 w-5" /><MessageCircle className="h-5 w-5" /><Send className="h-5 w-5" /><Bookmark className="ml-auto h-5 w-5" /></div>
        <div className="px-3 pb-3 pt-1.5 leading-snug">
          <span className="mr-1 font-semibold">{handle(brand.name)}</span>
          <Caption text={text} channel="instagram" className="inline" />
        </div>
      </div>
    );
  }
  if (channel === "facebook") {
    return (
      <div className="mx-auto max-w-[500px] overflow-hidden rounded-lg border border-slate-200 bg-white text-[14px] text-slate-900" data-mockup="facebook">
        <div className="flex items-center gap-2 px-3 pt-3"><Avatar brand={brand} />
          <div><div className="font-semibold leading-tight">{brand.name}</div><div className="flex items-center gap-1 text-[11px] text-slate-500">Just now · <Globe2 className="h-3 w-3" /></div></div>
        </div>
        <div className="px-3 py-2 leading-snug"><Caption text={text} channel="facebook" /></div>
        {img && <Media channel="facebook" view={view} brand={brand} />}
        <div className="flex justify-around border-t border-slate-200 py-1.5 text-[12px] font-semibold text-slate-600"><span className="inline-flex items-center gap-1"><ThumbsUp className="h-4 w-4" />Like</span><span className="inline-flex items-center gap-1"><MessageCircle className="h-4 w-4" />Comment</span><span className="inline-flex items-center gap-1"><Share2 className="h-4 w-4" />Share</span></div>
      </div>
    );
  }
  if (channel === "linkedin") {
    return (
      <div className="mx-auto max-w-[520px] overflow-hidden rounded-lg border border-slate-200 bg-white text-[14px] text-slate-900" data-mockup="linkedin">
        <div className="flex items-center gap-2 px-3 pt-3"><Avatar brand={brand} size={44} round={false} />
          <div><div className="font-semibold leading-tight">{brand.name}</div><div className="text-[11px] text-slate-500">Now · <Globe2 className="inline h-3 w-3" /></div></div>
        </div>
        <div className="px-3 py-2 leading-snug"><Caption text={text} channel="linkedin" /></div>
        {img && <Media channel="linkedin" view={view} brand={brand} />}
        <div className="flex justify-around border-t border-slate-200 py-1.5 text-[12px] font-semibold text-slate-600"><span className="inline-flex items-center gap-1"><ThumbsUp className="h-4 w-4" />Like</span><span className="inline-flex items-center gap-1"><MessageCircle className="h-4 w-4" />Comment</span><span className="inline-flex items-center gap-1"><Repeat2 className="h-4 w-4" />Repost</span><span className="inline-flex items-center gap-1"><Send className="h-4 w-4" />Send</span></div>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[500px] rounded-lg border border-slate-200 bg-white p-3 text-[13px] text-slate-900" data-mockup="simple">
      <div className="mb-2 flex items-center gap-2"><Avatar brand={brand} size={30} /><span className="font-semibold">{brand.name}</span><span className="ml-auto text-[11px] text-slate-500">{CHANNEL_NAME[channel] || channel}</span></div>
      <p className="whitespace-pre-wrap break-words leading-snug">{text}</p>
      {img && <div className="mt-2 overflow-hidden rounded"><Media channel={channel} view={view} brand={brand} /></div>}
    </div>
  );
}

function handle(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 30) || "yourbusiness";
}

function SocialPreview({ view, brand }: { view: DraftView; brand: MockupBrand }) {
  const channels = mockupChannels(view);
  const [active, setActive] = useState(channels[0]);
  const ch = channels.includes(active) ? active : channels[0];
  const text = captionFor(view, ch);
  const tags = hashtagCount(text);
  return (
    <div className="space-y-2" data-draft-preview="social">
      {channels.length > 1 && <Tabs label="Channel" value={ch} onChange={setActive} items={channels.map((c) => ({ key: c, label: CHANNEL_NAME[c] || c }))} />}
      <div className="rounded-md bg-slate-100 p-3">
        <SocialMockup key={ch} channel={ch} text={text} view={view} brand={brand} />
      </div>
      <p className="text-[11px] text-slate-500" data-mockup-facts>
        {CHANNEL_NAME[ch] || ch}: {text.length.toLocaleString()} characters{ch === "instagram" ? " of 2,200" : ""} · {tags} hashtag{tags === 1 ? "" : "s"}
        {ch === "facebook" && view.imageUrl ? " · Facebook shows a picture with little or no writing on it to more people." : ""}
      </p>
      <p className="text-[11px] text-slate-400" data-close-preview>{CLOSE_PREVIEW_WORDS}</p>
    </div>
  );
}

// ── Email ───────────────────────────────────────────────────────────────────

/** The merge sample a draft preview fills with: the sender's tags are the business's own name. PURE. */
export function senderSample(name: string | null | undefined): MergeSample | undefined {
  const n = String(name || "").trim();
  return n ? { values: { "my business name": n, "your business name": n } } : undefined;
}

function EmailPreview({ view, brand }: { view: DraftView; brand: MockupBrand }) {
  const [device, setDevice] = useState<"desktop" | "phone">("desktop");
  const [dark, setDark] = useState(false);
  const sent = useMemo(() => emailDocument(view.bodyHtml || view.body), [view.bodyHtml, view.body]);
  // The sender's own tags are THIS business, never the sample "Your Business" (agent output r3, 9 Dec 2026).
  const shown = useMemo(() => inboxPreview(sent, device === "phone" ? "mobile" : "apple", { dark, sample: senderSample(brand.name) }), [sent, device, dark, brand.name]);
  const from = view.fromName || brand.name;
  return (
    <div className="space-y-2" data-draft-preview="email">
      <div className={`rounded-md border px-3 py-2 text-[12px] ${dark ? "border-slate-700 bg-slate-900 text-slate-100" : "border-slate-200 bg-white text-slate-900"}`} data-inbox-line>
        <div className="flex items-baseline gap-2">
          <span className="font-semibold">{from}</span>
          <span className={`ml-auto text-[10px] ${dark ? "text-slate-400" : "text-slate-500"}`}>Now</span>
        </div>
        <div className="truncate"><span className="font-semibold">{view.subject || "(no subject yet)"}</span>
          {view.preheader && <span className={dark ? "text-slate-400" : "text-slate-500"}> — {view.preheader}</span>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Tabs label="Screen" value={device} onChange={setDevice} items={[{ key: "desktop", label: "Desktop" }, { key: "phone", label: "Phone" }]} />
        <button type="button" onClick={() => setDark((v) => !v)} aria-pressed={dark} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-50" data-dark-toggle>
          {dark ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}{dark ? "Light" : "Dark"}
        </button>
      </div>
      <ScaledFrame key={`${device}-${dark}`} width={shown.width} srcDoc={shown.html} title="This email, as an inbox shows it" />
      {shown.notes.length > 0 && <p className="text-[11px] text-slate-500">{shown.notes.join(" ")}</p>}
    </div>
  );
}

// ── Reply ───────────────────────────────────────────────────────────────────

function ReplyPreview({ view, brand }: { view: DraftView; brand: MockupBrand }) {
  const text = plainCaption(view.body ? (/<[a-z][^>]*>/i.test(view.body) ? view.body.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>\s*<p[^>]*>/gi, "\n\n").replace(/<[^>]+>/g, "") : view.body) : "");
  if (!text) return null;
  return (
    <div className="rounded-md bg-slate-100 p-3" data-draft-preview="reply">
      {view.subject && <p className="mb-1 text-[11px] font-semibold text-slate-600">{view.subject}</p>}
      <div className="flex items-end gap-2">
        <Avatar brand={brand} size={26} />
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-[13px] leading-snug text-slate-900 shadow-sm ring-1 ring-slate-200">{text}</div>
      </div>
      <p className="mt-1.5 text-[11px] text-slate-500">How {brand.name} answers, as the customer sees it.</p>
    </div>
  );
}

export function DraftPreview({ kind, view, brand, loadPreview, refreshKey = 0, header }: {
  kind: DraftKind;
  view: DraftView;
  brand: MockupBrand;
  /** POST the blog post's preview route (ARION); without it the blog is drawn here only. */
  loadPreview?: (path: string) => Promise<unknown>;
  /** Bumped after a saved edit, so a preview already asked for is asked for again. */
  refreshKey?: number;
  header?: ReactNode;
}) {
  const b: MockupBrand = { name: view.businessName || brand.name || "Your business", logoUrl: view.logoUrl || brand.logoUrl };
  return (
    <div className="space-y-1.5" data-draft-preview-kind={kind}>
      {header}
      {kind === "blog" && <BlogPreview view={view} loadPreview={loadPreview} refreshKey={refreshKey} />}
      {kind === "social" && <SocialPreview view={view} brand={b} />}
      {kind === "email" && <EmailPreview view={view} brand={b} />}
      {kind === "reply" && <ReplyPreview view={view} brand={b} />}
    </div>
  );
}

export default DraftPreview;
