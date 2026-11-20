/**
 * design/video/pdf.ts — a PDF made of one picture a page (LinkedIn shows a carousel as a PDF document:
 * SCOPE_TLDR_SOCIAL_TEMPLATES decision 3). Each page is a JPEG drawn over the whole page at its real size;
 * written by our own code so the render page needs no print dialog and no library.
 *
 * Pure: bytes in, bytes out.
 */
export interface PdfPage { jpeg: Uint8Array; width: number; height: number }

const enc = new TextEncoder();

/** A PDF document of these pages (page size in points = the picture's pixels). */
export function pdfFromJpegs(pages: PdfPage[], title = ""): Uint8Array {
  if (!pages.length) throw new Error("A PDF needs at least one page.");
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let length = 0;
  const push = (b: Uint8Array | string) => { const u = typeof b === "string" ? enc.encode(b) : b; chunks.push(u); length += u.length; };
  const obj = (n: number, body: (Uint8Array | string)[]) => { offsets[n] = length; push(`${n} 0 obj\n`); body.forEach(push); push("\nendobj\n"); };
  // Object numbers: 1 catalog, 2 pages, 3 info, then per page: page, content, image.
  const pageObj = (i: number) => 4 + i * 3;
  push("%PDF-1.4\n%âãÏÓ\n");
  obj(1, ["<< /Type /Catalog /Pages 2 0 R >>"]);
  obj(2, [`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${pageObj(i)} 0 R`).join(" ")}] >>`]);
  obj(3, [`<< /Title (${title.replace(/[()\]/g, " ").replace(/[^\x20-\x7E]/g, "")}) /Producer (IDA) >>`]);
  pages.forEach((p, i) => {
    const n = pageObj(i);
    const content = `q ${p.width} 0 0 ${p.height} 0 0 cm /Im0 Do Q`;
    obj(n, [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.width} ${p.height}] /Resources << /XObject << /Im0 ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`]);
    obj(n + 1, [`<< /Length ${content.length} >>\nstream\n${content}\nendstream`]);
    obj(n + 2, [`<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`, p.jpeg, "\nendstream"]);
  });
  const count = 4 + pages.length * 3;
  const xref = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let n = 1; n < count; n++) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(length);
  let at = 0;
  for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}

/** How many pages a PDF has (its /Count), for checks. */
export function pdfPageCount(bytes: Uint8Array): number {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, Math.min(bytes.length, 4096)));
  const m = /\/Type \/Pages \/Count (\d+)/.exec(head);
  return m ? Number(m[1]) : 0;
}
