// lib/simplePdf.ts - A SMALL PDF WRITER FOR A TEXT DOCUMENT (the Strategic Business Plan's "Download PDF", approved
// mockup MOCKUP_PLAN_INTERVIEW_IN_CHAT v6, 22 Nov 2026). The plan is a document the owner keeps, prints and hands to
// a banker or a partner: headings, paragraphs and lists, on Letter pages, in the two fonts every PDF reader has
// (Helvetica and Helvetica-Bold). No library, no server, nothing sent anywhere: the file is made in the browser from
// what is on screen. PURE (bytes out); the page calls savePdf to hand it to the browser.
//
// Text is WinAnsi (Latin-1 with the usual quotes and dashes); anything else is written as "?" rather than dropped.

export type PdfBlock =
  | { kind: "title"; text: string }
  | { kind: "meta"; text: string }
  | { kind: "heading"; text: string }
  | { kind: "subheading"; text: string }
  | { kind: "para"; text: string }
  | { kind: "bullet"; text: string }
  | { kind: "space" }
  | { kind: "pagebreak" };

const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN = 64;
const STYLE: Record<Exclude<PdfBlock["kind"], "space" | "pagebreak">, { size: number; bold: boolean; lead: number; before: number; gray?: boolean }> = {
  title: { size: 20, bold: true, lead: 25, before: 0 },
  meta: { size: 9.5, bold: false, lead: 13, before: 2, gray: true },
  heading: { size: 14, bold: true, lead: 19, before: 16 },
  subheading: { size: 11, bold: true, lead: 15, before: 9 },
  para: { size: 10.5, bold: false, lead: 15, before: 4 },
  bullet: { size: 10.5, bold: false, lead: 15, before: 2 },
};

// Helvetica's widths (1/1000 em) for the printable ASCII range 32..126; other characters use the average.
const W_REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const W_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];

// The characters outside Latin-1 that WinAnsi has (quotes, dashes, the bullet, the ellipsis, the euro).
const WIN: Record<number, number> = { 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x2026: 0x85, 0x20ac: 0x80, 0x2192: 0x3e, 0x203a: 0x3e, 0x00a0: 0x20 };
/** One character as its WinAnsi byte ("?" when the font has none). PURE. */
export function winByte(ch: string): number {
  const c = ch.codePointAt(0) ?? 63;
  if (c >= 32 && c <= 126) return c;
  if (c >= 0xa0 && c <= 0xff) return c;
  return WIN[c] ?? 63;
}
/** A text's width in points. PURE. */
export function textWidth(text: string, size: number, bold: boolean): number {
  const table = bold ? W_BOLD : W_REG;
  let w = 0;
  for (const ch of text) {
    const b = winByte(ch);
    w += b >= 32 && b <= 126 ? table[b - 32] : 556;
  }
  return (w * size) / 1000;
}
/** Break a text into lines no wider than `max` points; a word longer than a line is cut. PURE. */
export function wrapText(text: string, size: number, bold: boolean, max: number): string[] {
  const out: string[] = [];
  for (const para of String(text || "").split(/\r?\n/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      let w = word;
      while (textWidth(w, size, bold) > max) {
        let n = w.length - 1;
        while (n > 1 && textWidth(w.slice(0, n), size, bold) > max) n -= 1;
        if (line) { out.push(line); line = ""; }
        out.push(w.slice(0, n));
        w = w.slice(n);
      }
      const next = line ? `${line} ${w}` : w;
      if (textWidth(next, size, bold) <= max) line = next;
      else { out.push(line); line = w; }
    }
    out.push(line);
  }
  return out.length ? out : [""];
}

const esc = (text: string): string => {
  let s = "";
  for (const ch of text) {
    const b = winByte(ch);
    if (b === 0x28 || b === 0x29 || b === 0x5c) s += `\\${String.fromCharCode(b)}`;
    else if (b < 127) s += String.fromCharCode(b);
    else s += `\\${b.toString(8).padStart(3, "0")}`;
  }
  return s;
};

/** Lay the blocks out on pages. -> each page's content stream. PURE. */
export function layoutPages(blocks: ReadonlyArray<PdfBlock>, footer = ""): string[] {
  const pages: string[][] = [[]];
  let y = PAGE_H - MARGIN;
  const width = PAGE_W - MARGIN * 2;
  const newPage = () => { pages.push([]); y = PAGE_H - MARGIN; };
  for (const b of blocks) {
    if (b.kind === "pagebreak") { if (pages[pages.length - 1].length) newPage(); continue; }
    if (b.kind === "space") { y -= 8; continue; }
    const st = STYLE[b.kind];
    const indent = b.kind === "bullet" ? 14 : 0;
    const lines = wrapText(b.text, st.size, st.bold, width - indent);
    // A heading never sits alone at the foot of a page.
    const need = st.before + st.lead * (b.kind === "heading" || b.kind === "subheading" ? Math.min(lines.length, 2) + 2 : 1);
    if (y - need < MARGIN + 18) newPage();
    y -= st.before;
    lines.forEach((line, i) => {
      if (y - st.lead < MARGIN + 18) newPage();
      y -= st.lead;
      const page = pages[pages.length - 1];
      const gray = st.gray ? "0.42 g" : "0.06 g";
      if (b.kind === "bullet" && i === 0) page.push(`BT ${gray} /F1 ${st.size} Tf ${MARGIN + 2} ${y.toFixed(1)} Td (\\225) Tj ET`);
      page.push(`BT ${gray} /${st.bold ? "F2" : "F1"} ${st.size} Tf ${MARGIN + indent} ${y.toFixed(1)} Td (${esc(line)}) Tj ET`);
    });
  }
  return pages.map((p, i) => {
    const foot = `${footer ? `${footer} · ` : ""}Page ${i + 1} of ${pages.length}`;
    return [...p, `BT 0.42 g /F1 8.5 Tf ${MARGIN} ${MARGIN - 22} Td (${esc(foot)}) Tj ET`].join("\n");
  });
}

/** The PDF file. PURE. */
export function makePdf(blocks: ReadonlyArray<PdfBlock>, opts: { title?: string; footer?: string } = {}): Uint8Array {
  const streams = layoutPages(blocks, opts.footer || "");
  const objects: string[] = [];
  const add = (body: string) => { objects.push(body); return objects.length; };
  const catalog = add("");
  const pagesObj = add("");
  const f1 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const f2 = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const kids: number[] = [];
  for (const s of streams) {
    const content = add(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${content} 0 R >>`));
  }
  objects[catalog - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objects[pagesObj - 1] = `<< /Type /Pages /Kids [${kids.map((k) => `${k} 0 R`).join(" ")}] /Count ${kids.length} >>`;
  const info = add(`<< /Title (${esc(opts.title || "Document")}) /Producer (IDA) >>`);
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${body}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root ${catalog} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  // Every character written above is one byte (the escapes keep it ASCII).
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i += 1) bytes[i] = out.charCodeAt(i) & 0xff;
  return bytes;
}

/** Hand the file to the browser (a download named for the document). */
export function savePdf(bytes: Uint8Array, filename: string): void {
  const blob = new Blob([bytes as BlobPart], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
