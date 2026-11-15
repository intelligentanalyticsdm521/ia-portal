/**
 * design/ui/SlotEditors.tsx — one editor per slot type. Content only: nothing
 * here can write a color, a size or a font.
 */
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ImageValue, LinkValue, SlotRecord, SlotValue } from "../schema";
import type { SlotSpec } from "../widgets/types";
import { IconPicker, IconPreview } from "./IconPicker";
import { ColorPick } from "./StyleControls";
import { EMAIL_MERGE_TAGS } from "../email/mergeTags";

export const field: React.CSSProperties = {
  width: "100%", boxSizing: "border-box", padding: "7px 9px", border: "1px solid #CBD5E1", borderRadius: 6,
  fontSize: 13, fontFamily: "inherit", background: "#fff", color: "#0F1F2A",
};
export const label: React.CSSProperties = { display: "grid", gap: 4, fontSize: 12, fontWeight: 600, color: "#334155" };
export const smallBtn: React.CSSProperties = {
  border: "1px solid #CBD5E1", background: "#fff", borderRadius: 6, padding: "4px 9px", fontSize: 12, cursor: "pointer", color: "#0F1F2A",
};

/**
 * "Write with AI" for one field (Email Studio, 23 Oct 2026). The caller draws
 * it; the builder only says which field and hands back the words. `rich`: the
 * value is a rich-text block (paragraphs kept as HTML).
 */
export type TextAssist = (a: { kind: "subject" | "text"; value: string; source?: string; rich?: boolean; onChange: (v: string) => void }) => React.ReactNode;

export interface PickImage {
  (current: ImageValue | null): Promise<ImageValue | null>;
}

/** A merge tag as the send path reads it: {{first name|reader}} (the words after the bar print when the contact has none). */
export function mergeTag(name: string, fallback: string): string {
  const f = fallback.replace(/[{}|]/g, "").trim();
  return f ? `{{${name}|${f}}}` : `{{${name}}}`;
}

/** What a personal tag prints for a contact with no value, unless the author changes it. */
const DEFAULT_FALLBACK: Record<string, string> = { "first name": "reader", "full name": "reader", "last name": "", "business name": "your business", company: "your business", city: "your area" };

/**
 * "Insert dynamic tag" (D-BUILDER-DYNAMIC-TAGS): pick a tag, say what it
 * prints when the contact has no value, insert. Nobody types {{...}} by hand.
 */
export function DynamicTagPicker({ onInsert }: { onInsert: (tag: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("first name");
  const [fallback, setFallback] = useState(DEFAULT_FALLBACK["first name"]);
  const personal = EMAIL_MERGE_TAGS[name]?.personal;
  if (!open) return <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-dynamic-tag" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(true)}>Insert dynamic tag</button>;
  return (
    <div style={{ display: "grid", gap: 6, padding: 8, border: "1px solid #CBD5E1", borderRadius: 6, background: "#F8FAFC" }} data-testid="ds-dynamic-tag-picker">
      <label style={label}>Dynamic tag
        <select style={field} value={name} onChange={(e) => { setName(e.target.value); setFallback(DEFAULT_FALLBACK[e.target.value] ?? ""); }}>
          {Object.keys(EMAIL_MERGE_TAGS).map((k) => <option key={k} value={k}>{k}{EMAIL_MERGE_TAGS[k].personal ? "" : " (yours)"}</option>)}
        </select>
      </label>
      {personal && (
        <label style={label}>When a contact has none, show
          <input style={field} value={fallback} onChange={(e) => setFallback(e.target.value)} placeholder="reader" />
        </label>
      )}
      <span style={{ fontSize: 11, color: "#64748B" }}>Inserts <code>{mergeTag(name, personal ? fallback : "")}</code></span>
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" style={{ ...smallBtn, background: "#0F1F2A", color: "#fff" }} onMouseDown={(e) => e.preventDefault()} onClick={() => { onInsert(mergeTag(name, personal ? fallback : "")); setOpen(false); }}>Insert</button>
        <button type="button" style={smallBtn} onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}

/** Insert text at the cursor of an input or a text area, answering the new value. */
function insertAtCursor(el: HTMLInputElement | HTMLTextAreaElement | null, current: string, text: string): string {
  if (!el) return current + text;
  const a = el.selectionStart ?? current.length;
  const b = el.selectionEnd ?? a;
  const next = current.slice(0, a) + text + current.slice(b);
  requestAnimationFrame(() => { try { el.focus(); el.setSelectionRange(a + text.length, a + text.length); } catch { /* detached */ } });
  return next;
}

function TextSlot({ id, spec, value, onChange, tags, assist, fields }: { id: string; spec: SlotSpec; value: string; onChange: (v: string) => void; tags?: boolean; assist?: React.ReactNode; fields?: { key: string; label: string }[] | null }) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <label style={label} htmlFor={id}>{spec.label}
        {spec.multiline
          ? <textarea ref={ref} id={id} style={{ ...field, minHeight: 70 }} value={value} placeholder={spec.placeholder} onChange={(e) => onChange(e.target.value)} />
          : <input ref={ref} id={id} style={field} value={value} placeholder={spec.placeholder} onChange={(e) => onChange(e.target.value)} />}
      </label>
      {tags && <DynamicTagPicker onInsert={(t) => onChange(insertAtCursor(ref.current, value, t))} />}
      {fields && fields.length > 0 && <FieldPicker fields={fields} onInsert={(t) => onChange(insertAtCursor(ref.current, value, t))} />}
      {assist}
    </div>
  );
}

/**
 * The rich-text editor (D-BUILDER-TEXT-EDITOR): Visual | HTML. Visual is
 * typed like a document: Enter starts a new paragraph, the buttons make bold,
 * italic, underline, a link and bulleted or numbered lists. The HTML stays
 * the stored value (the compiler's allow-list cleans it either way).
 */
export function RichTextEditor({ id, value, onChange, tags, fields }: { id: string; value: string; onChange: (v: string) => void; tags?: boolean; fields?: { key: string; label: string }[] | null }) {
  const [mode, setMode] = useState<"visual" | "html">("visual");
  const box = useRef<HTMLDivElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const emitted = useRef<string | null>(null);
  const saved = useRef<Range | null>(null);
  const [linking, setLinking] = useState<string | null>(null);
  // Only a change from outside (undo, AI, another widget) rewrites the editor; typing never jumps the cursor.
  useEffect(() => {
    if (mode !== "visual" || !box.current) return;
    if (emitted.current === value) return;
    box.current.innerHTML = value || "<p><br></p>";
    emitted.current = value;
  }, [value, mode]);
  const read = () => {
    if (!box.current) return;
    const html = cleanEditorHtml(box.current.innerHTML);
    emitted.current = html;
    onChange(html);
  };
  const keep = () => {
    const sel = box.current?.ownerDocument.getSelection();
    if (sel && sel.rangeCount && box.current?.contains(sel.anchorNode)) saved.current = sel.getRangeAt(0).cloneRange();
  };
  const back = () => {
    const sel = box.current?.ownerDocument.getSelection();
    box.current?.focus();
    if (sel && saved.current) { sel.removeAllRanges(); sel.addRange(saved.current); }
  };
  const run = (cmd: string, arg?: string) => {
    back();
    document.execCommand(cmd, false, arg);
    read();
  };
  const tool = (lbl: string, title: string, on: () => void, style?: React.CSSProperties) => (
    <button type="button" title={title} aria-label={title} style={{ ...smallBtn, minWidth: 28, padding: "3px 7px", ...style }} onMouseDown={(e) => { e.preventDefault(); keep(); }} onClick={on}>{lbl}</button>
  );
  return (
    <div style={{ display: "grid", gap: 6 }} data-testid="ds-rich-editor">
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
        <div role="tablist" aria-label="Editor" style={{ display: "flex", border: "1px solid #CBD5E1", borderRadius: 6, overflow: "hidden", marginRight: 6 }}>
          {(["visual", "html"] as const).map((m) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} style={{ border: 0, padding: "4px 10px", fontSize: 12, cursor: "pointer", background: mode === m ? "#0F1F2A" : "#fff", color: mode === m ? "#fff" : "#0F1F2A" }}
              onClick={() => { if (m === "visual") emitted.current = null; setMode(m); }}>{m === "visual" ? "Visual" : "HTML"}</button>
          ))}
        </div>
        {mode === "visual" && (
          <>
            {tool("B", "Bold", () => run("bold"), { fontWeight: 800 })}
            {tool("I", "Italic", () => run("italic"), { fontStyle: "italic" })}
            {tool("U", "Underline", () => run("underline"), { textDecoration: "underline" })}
            {tool("Link", "Link", () => { keep(); setLinking("https://"); })}
            {tool("•", "Bulleted list", () => run("insertUnorderedList"))}
            {tool("1.", "Numbered list", () => run("insertOrderedList"))}
          </>
        )}
      </div>
      {linking !== null && mode === "visual" && (
        <div style={{ display: "flex", gap: 4 }}>
          <input style={field} aria-label="Link address" value={linking} onChange={(e) => setLinking(e.target.value)} placeholder="https://… or /contact/" />
          <button type="button" style={smallBtn} onClick={() => { const href = linking.trim(); setLinking(null); if (href) run("createLink", href); }}>Apply</button>
          <button type="button" style={smallBtn} onClick={() => { setLinking(null); run("unlink"); }}>Remove</button>
        </div>
      )}
      {mode === "visual" ? (
        <div ref={box} id={id} role="textbox" aria-multiline="true" aria-label="Text" contentEditable suppressContentEditableWarning
          style={{ ...field, minHeight: 120, lineHeight: 1.5, outline: "none", overflowWrap: "anywhere" }}
          onFocus={() => { try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch { /* old browser */ } }}
          onInput={read} onBlur={read} onKeyUp={keep} onMouseUp={keep}
          onPaste={(e) => { e.preventDefault(); const t = e.clipboardData.getData("text/plain"); document.execCommand("insertText", false, t); read(); }} />
      ) : (
        <textarea ref={area} id={id} style={{ ...field, minHeight: 140, fontFamily: "Consolas, monospace", fontSize: 12 }} value={value} onChange={(e) => onChange(e.target.value)} />
      )}
      {tags && <DynamicTagPicker onInsert={(t) => {
        if (mode === "html") { onChange(insertAtCursor(area.current, value, t)); return; }
        back();
        document.execCommand("insertText", false, t);
        read();
      }} />}
      {fields && fields.length > 0 && <FieldPicker fields={fields} onInsert={(t) => {
        if (mode === "html") { onChange(insertAtCursor(area.current, value, t)); return; }
        back();
        document.execCommand("insertText", false, t);
        read();
      }} />}
    </div>
  );
}

/** What the visual editor holds, as the stored HTML: paragraphs, not the browser's divs. */
export function cleanEditorHtml(html: string): string {
  let s = String(html || "")
    .replace(/<div>/gi, "<p>").replace(/<\/div>/gi, "</p>")
    .replace(/<p><br><\/p>$/i, "")
    .replace(/\sstyle="[^"]*"/gi, "")
    .replace(/<b>/gi, "<strong>").replace(/<\/b>/gi, "</strong>")
    .replace(/<i>/gi, "<em>").replace(/<\/i>/gi, "</em>")
    .trim();
  if (s && !/^<(p|ul|ol|h[2-6]|blockquote)\b/i.test(s)) s = `<p>${s}</p>`;
  return s;
}

/** The site's pages, for "Pick one of my pages" on every link (parity spec C30). */
export const PagesForLinks = createContext<{ title: string; path: string }[]>([]);
/** The merge fields a Documents widget can insert (parity spec item 18, D1): key and words. */
export const DocumentFields = createContext<{ key: string; label: string }[] | null>(null);

/** The networks Social icons can show, with their logos. */
export const NETWORKS: { value: string; label: string }[] = [
  { value: "facebook", label: "Facebook" }, { value: "instagram", label: "Instagram" }, { value: "linkedin", label: "LinkedIn" },
  { value: "x-social", label: "X (Twitter)" }, { value: "youtube", label: "YouTube" }, { value: "tiktok", label: "TikTok" },
  { value: "google", label: "Google" }, { value: "website", label: "Website (any other address)" },
];

/** "YYYY-MM-DD HH:MM" (what a Countdown stores) to and from the browser's date-and-time box. */
export const toLocalInput = (v: string) => (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(v) ? v.slice(0, 16).replace(" ", "T") : "");
export const fromLocalInput = (v: string) => (v ? v.slice(0, 16).replace("T", " ") : "");

/** Is this a YouTube or Vimeo address the Video widget can play? Answers its picture too. */
export function videoCheck(url: string): { ok: boolean; thumb: string } {
  const yt = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,15})/.exec(url)?.[1];
  if (yt) return { ok: true, thumb: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` };
  return { ok: /vimeo\.com\/(\d+)/.test(url), thumb: "" };
}

export function SlotEditor({ name, spec, value, onChange, pickImage, assist, tags }: {
  name: string;
  spec: SlotSpec;
  value: SlotValue | undefined;
  onChange: (v: SlotValue) => void;
  pickImage?: PickImage;
  /** Email Studio's "Write with AI" for a text or rich-text block. */
  assist?: (value: string, onChange: (v: string) => void, rich: boolean) => React.ReactNode;
  /** Email: "Insert dynamic tag" beside words (merge tags with a fallback). */
  tags?: boolean;
}) {
  const id = `slot-${name}`;
  const docFields = useContext(DocumentFields);
  // A small heading over the field ("Both kinds") and one line under it.
  if (spec.heading || spec.help) {
    const { heading, help, ...bare } = spec;
    return (
      <div style={{ display: "grid", gap: 4 }} data-slot={name}>
        {heading && <strong style={{ fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", color: "#64748B", marginTop: 4 }}>{heading}</strong>}
        <SlotEditor name={name} spec={bare} value={value} onChange={onChange} pickImage={pickImage} assist={assist} tags={tags} />
        {help && <span style={{ fontSize: 11, color: "#475569", background: "#FFF6D6", border: "1px dashed #E8C65A", borderRadius: 6, padding: "6px 8px" }}>{help}</span>}
      </div>
    );
  }
  switch (spec.type) {
    case "choice":
      if (spec.look === "cards") {
        // Each choice a card with its line under it (the Menu's Opens, approved 15 Nov 2026).
        const cur = String(value ?? spec.default ?? spec.choices?.[0]?.value ?? "");
        return (
          <div role="radiogroup" aria-label={spec.label} style={{ display: "grid", gap: 6 }} data-tour={/^Opens$/.test(spec.label) ? "ds-menu-opens" : undefined}>
            <span style={label}>{spec.label}</span>
            {(spec.choices ?? []).map((c) => {
              const on = c.value === cur;
              return (
                <button key={c.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(c.value)}
                  style={{ display: "grid", gridTemplateColumns: "14px 1fr", gap: 8, alignItems: "start", textAlign: "left", padding: "8px 10px", borderRadius: 8, cursor: "pointer", border: `1px solid ${on ? "#2563EB" : "#CBD5E1"}`, background: on ? "#EAF1FF" : "#fff", color: "#0F1F2A", font: "inherit" }}>
                  <span aria-hidden="true" style={{ width: 14, height: 14, marginTop: 2, borderRadius: "50%", boxSizing: "border-box", border: `2px solid ${on ? "#2563EB" : "#94A3B8"}`, background: on ? "radial-gradient(#2563EB 0 3px, transparent 4px)" : "none" }} />
                  <span style={{ display: "grid", gap: 1 }}><b style={{ fontSize: 13 }}>{c.label}</b>{c.help && <small style={{ color: "#64748B", fontSize: 11.5 }}>{c.help}</small>}</span>
                </button>
              );
            })}
          </div>
        );
      }
      return (
        <label style={label} htmlFor={id}>{spec.label}
          <select id={id} style={field} value={String(value ?? spec.choices?.[0]?.value ?? "")} onChange={(e) => onChange(e.target.value)}>
            {(spec.choices ?? []).map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            {value && typeof value === "string" && !(spec.choices ?? []).some((c) => c.value === value) && <option value={value}>{value}</option>}
          </select>
        </label>
      );
    case "datetime":
      return (
        <label style={label} htmlFor={id}>{spec.label}
          <input id={id} type="datetime-local" style={field} value={toLocalInput(String(value ?? ""))} onChange={(e) => onChange(fromLocalInput(e.target.value))} />
        </label>
      );
    case "network":
      return (
        <div style={{ display: "grid", gap: 4 }}>
          <label style={label} htmlFor={id}>{spec.label}
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <IconPreview value={String(value ?? "website")} />
              <select id={id} style={field} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)}>
                <option value="">Pick a network</option>
                {NETWORKS.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}
              </select>
            </div>
          </label>
        </div>
      );
    case "color":
      return <ColorPick label={spec.label} value={typeof value === "string" ? value : undefined} onChange={(v) => onChange(v ?? null)} />;
    case "text":
    case "data": {
      const isVideo = /YouTube or Vimeo/.test(spec.label);
      const v = String(value ?? "");
      const check = isVideo && v ? videoCheck(v) : null;
      return (
        <div style={{ display: "grid", gap: 4 }}>
          <TextSlot id={id} spec={spec} value={v} onChange={(x) => onChange(x)} tags={tags && spec.type === "text"} fields={docFields}
            assist={assist && spec.type === "text" && spec.multiline ? assist(v, (x) => onChange(x), false) : undefined} />
          {check && !check.ok && <span role="alert" style={{ fontSize: 11, color: "#B91C1C" }}>That is not a YouTube or Vimeo address the video can play. Copy the address from the video's Share button.</span>}
          {check?.thumb && <img src={check.thumb} alt="" style={{ width: "100%", maxHeight: 120, objectFit: "cover", borderRadius: 6 }} />}
        </div>
      );
    }
    case "richtext":
      return (
        <div style={{ ...label }}>
          <span>{spec.label}</span>
          <RichTextEditor id={id} value={String(value ?? "")} onChange={(v) => onChange(v)} tags={tags} fields={docFields} />
          {assist && assist(String(value ?? ""), (v) => onChange(v), true)}
        </div>
      );
    case "html":
      return (
        <label style={label} htmlFor={id}>{spec.label}
          <textarea id={id} style={{ ...field, minHeight: 160, fontFamily: "Consolas, monospace", fontSize: 12 }} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
        </label>
      );
    case "number":
      return (
        <label style={label} htmlFor={id}>{spec.label}
          <input id={id} type="number" step="any" style={field} value={value === null || value === undefined ? "" : Number(value)} onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))} />
        </label>
      );
    case "bool":
      return (
        <label style={{ ...label, display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={(value ?? spec.default) === true} onChange={(e) => onChange(e.target.checked)} />{spec.label}
        </label>
      );
    case "icon":
      // The Icon library: preview, categories, search, recent, Upload SVG (parity spec item 8).
      return <IconPicker id={id} label={spec.label} value={value ?? null} onChange={onChange} />;
    case "link":
      return <LinkEditor id={id} spec={spec} value={value} onChange={onChange} />;
    case "image":
      return <ImageEditor spec={spec} value={value} onChange={onChange} pickImage={pickImage} />;
    case "list":
      return <ListEditor name={name} spec={spec} value={value} onChange={onChange} pickImage={pickImage} tags={tags} />;
    default:
      return null;
  }
}

function LinkEditor({ id, spec, value, onChange }: { id: string; spec: SlotSpec; value: SlotValue | undefined; onChange: (v: SlotValue) => void }) {
  const l: LinkValue = value && typeof value === "object" && !Array.isArray(value) ? (value as unknown as LinkValue) : { href: typeof value === "string" ? value : "" };
  const pages = useContext(PagesForLinks);
  const put = (patch: Partial<LinkValue>) => { const next = { ...l, ...patch }; onChange(next.href ? (next as unknown as SlotValue) : null); };
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <label style={label} htmlFor={id}>{spec.label}
        <input id={id} style={field} placeholder="/contact/, https://…, mailto: or tel:" value={l.href ?? ""} onChange={(e) => put({ href: e.target.value })} />
      </label>
      <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
        {pages.length > 0 && (
          <select aria-label={`${spec.label}: one of my pages`} style={{ ...field, width: "auto", flex: 1, padding: "4px 6px", fontSize: 12 }} value="" onChange={(e) => { if (e.target.value) put({ href: e.target.value }); }}>
            <option value="">Pick one of my pages…</option>
            {pages.map((p) => <option key={p.path} value={p.path}>{p.title} ({p.path})</option>)}
          </select>
        )}
        <button type="button" style={{ ...smallBtn, fontSize: 11 }} onClick={() => put({ href: "mailto:" })}>Email</button>
        <button type="button" style={{ ...smallBtn, fontSize: 11 }} onClick={() => put({ href: "tel:" })}>Phone</button>
      </div>
      <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center", color: "#475569" }}>
        <input type="checkbox" checked={!!l.newTab} onChange={(e) => put({ newTab: e.target.checked || undefined })} />Open in a new tab
      </label>
      <label style={{ fontSize: 12, display: "flex", gap: 6, alignItems: "center", color: "#475569" }}>
        <input type="checkbox" checked={!!l.nofollow} onChange={(e) => put({ nofollow: e.target.checked || undefined })} />Search engines do not follow it (nofollow)
      </label>
    </div>
  );
}

/** Documents: "Insert field" (parity spec item 18, D1): pick a field, never type its {{token}}. */
export function FieldPicker({ fields, onInsert }: { fields: { key: string; label: string }[]; onInsert: (token: string) => void }) {
  const [open, setOpen] = useState(false);
  const [key, setKey] = useState(fields[0]?.key ?? "");
  if (!open) return <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-insert-field" onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(true)}>Insert field</button>;
  return (
    <div style={{ display: "grid", gap: 6, padding: 8, border: "1px solid #CBD5E1", borderRadius: 6, background: "#F8FAFC" }} data-testid="ds-field-picker">
      <label style={label}>Field
        <select style={field} value={key} onChange={(e) => setKey(e.target.value)}>
          {fields.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
        </select>
      </label>
      <span style={{ fontSize: 11, color: "#64748B" }}>Prints the real value when the document is made; a blank line when there is none.</span>
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" style={{ ...smallBtn, background: "#0F1F2A", color: "#fff" }} onMouseDown={(e) => e.preventDefault()} onClick={() => { onInsert(`{{${key}}}`); setOpen(false); }}>Insert</button>
        <button type="button" style={smallBtn} onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}

function ImageEditor({ spec, value, onChange, pickImage }: { spec: SlotSpec; value: SlotValue | undefined; onChange: (v: SlotValue) => void; pickImage?: PickImage }) {
  const img: ImageValue | null = value && typeof value === "object" && !Array.isArray(value) && typeof (value as unknown as ImageValue).src === "string" ? (value as unknown as ImageValue) : null;
  const set = (patch: Partial<ImageValue>) => onChange({ ...(img ?? { src: "", alt: "" }), ...patch } as unknown as SlotValue);
  return (
    <div style={{ display: "grid", gap: 6, ...label }}>
      <span>{spec.label}</span>
      {img?.src && <img src={img.src} alt="" style={{ maxWidth: "100%", maxHeight: 110, objectFit: "contain", background: "#F1F5F9", borderRadius: 6 }} />}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {pickImage && (
          <button type="button" style={smallBtn} onClick={async () => { const got = await pickImage(img); if (got) onChange(got as unknown as SlotValue); }}>
            {img?.src ? "Change picture" : "Choose picture"}
          </button>
        )}
        {img && <button type="button" style={smallBtn} onClick={() => onChange(null)}>Remove</button>}
      </div>
      <input style={field} placeholder="Picture address" value={img?.src ?? ""} onChange={(e) => set({ src: e.target.value })} aria-label="Picture address" />
      <input style={field} placeholder="Describe the picture (alt text)" value={img?.alt ?? ""} onChange={(e) => set({ alt: e.target.value })} aria-label="Describe the picture" />
      <div style={{ display: "flex", gap: 6 }}>
        <input style={field} type="number" placeholder="Width" value={img?.width ?? ""} onChange={(e) => set({ width: e.target.value ? Number(e.target.value) : undefined })} aria-label="Width in pixels" />
        <input style={field} type="number" placeholder="Height" value={img?.height ?? ""} onChange={(e) => set({ height: e.target.value ? Number(e.target.value) : undefined })} aria-label="Height in pixels" />
      </div>
    </div>
  );
}

/**
 * Which row of a list is open in the panel, told to whoever asks (the Menu's
 * links: the canvas draws the open link's mega menu open, 15 Nov 2026).
 * `name` is the list's own name (`<widget id>-items` for a widget's slot).
 */
export const ListRowOpen = createContext<((name: string, index: number | null) => void) | null>(null);

/** Is a list item's field shown, given the item's other values (its `when`)? */
export function itemFieldShown(spec: SlotSpec, row: SlotRecord, item: Record<string, SlotSpec>): boolean {
  if (!spec.when) return true;
  const other = item[spec.when.key];
  const v = row[spec.when.key];
  const cur = v === undefined || v === null || v === "" ? String(other?.default ?? other?.choices?.[0]?.value ?? "") : String(v);
  return spec.when.is.includes(cur);
}

/** The short names a row's header shows for its picked choices ("two panels"). */
function rowChips(row: SlotRecord, item: Record<string, SlotSpec>): string[] {
  const out: string[] = [];
  for (const [k, s] of Object.entries(item)) {
    if (s.type !== "choice" || !itemFieldShown(s, row, item)) continue;
    const chip = s.choices?.find((c) => c.value === row[k])?.chip;
    if (chip) out.push(chip);
  }
  return out;
}

function ListEditor({ name, spec, value, onChange, pickImage, tags }: { name: string; spec: SlotSpec; value: SlotValue | undefined; onChange: (v: SlotValue) => void; pickImage?: PickImage; tags?: boolean }) {
  const rows: SlotRecord[] = Array.isArray(value) ? (value as SlotRecord[]) : [];
  const [open, setOpen] = useState<number | null>(rows.length ? 0 : null);
  const tell = useContext(ListRowOpen);
  useEffect(() => { tell?.(name, open); }, [tell, name, open]);
  useEffect(() => () => { tell?.(name, null); }, [tell, name]);
  const item = spec.item ?? {};
  const first = Object.keys(item)[0];
  const set = (next: SlotRecord[]) => onChange(next as SlotValue);
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <div style={{ ...label, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span>{spec.label}</span>
        <button type="button" style={smallBtn} onClick={() => { set([...rows, {}]); setOpen(rows.length); }}>{spec.addLabel ?? "+ Add"}</button>
      </div>
      {rows.map((r, i) => (
        <div key={i} style={{ border: "1px solid #E2E8F0", borderRadius: 6, background: "#F8FAFC" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 8px" }}>
            <button type="button" onClick={() => setOpen(open === i ? null : i)} style={{ flex: 1, textAlign: "left", background: "none", border: 0, cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#0F1F2A" }}>
              {open === i ? "▾" : "▸"} {String((first && typeof r[first] === "string" ? r[first] : "") || `Item ${i + 1}`).slice(0, 40)}
              {rowChips(r, item).map((c) => <span key={c} style={{ marginLeft: 6, fontSize: 10.5, fontWeight: 700, borderRadius: 999, padding: "1px 7px", background: "#EAF1FF", color: "#2563EB" }}>{c}</span>)}
            </button>
            <button type="button" style={smallBtn} aria-label="Move up" disabled={i === 0} onClick={() => { const n = [...rows]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set(n); }}>↑</button>
            <button type="button" style={smallBtn} aria-label="Move down" disabled={i === rows.length - 1} onClick={() => { const n = [...rows]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; set(n); }}>↓</button>
            <button type="button" style={smallBtn} aria-label="Remove" onClick={() => set(rows.filter((_, j) => j !== i))}>✕</button>
          </div>
          {open === i && (
            <div style={{ display: "grid", gap: 8, padding: "4px 8px 10px" }}>
              {Object.entries(item).filter(([, s]) => itemFieldShown(s, r, item)).map(([k, s]) => (
                <SlotEditor key={k} name={`${name}-${i}-${k}`} spec={s} value={r[k] ?? null} pickImage={pickImage} tags={tags}
                  onChange={(v) => set(rows.map((x, j) => (j === i ? { ...x, [k]: v } : x)))} />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
