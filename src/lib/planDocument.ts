// lib/planDocument.ts - THE PDF IS THE CLIENT DOCUMENT (decision 6 A, approved by Brandon 7 Dec 2026: "PDF in the header
// prints the seven tabs as the document you reviewed today, with the agency's logo"). The same seven tabs, in the same
// order, from the same data the screen shows: Summary, Where you stand, Strategy, 90 days, Forecast, Budget, Monthly
// review. The style follows the client document Brandon read on 7 Dec (reviews/ia-client-documents: a cover with the
// logo, one section a page, tiles, tables and bar charts with their source under each).
//
// planDocumentHtml is PURE (a string out, tested under node). printPlanDocument hands it to the browser's own print
// dialog (Save as PDF), so the logo and the charts are kept; the old text-only file (lib/simplePdf) stays on the old page.

export interface DocChart { title: string; from: string; labels: string[]; data: Array<number | null>; values: string[] }
export interface DocTask { title: string; who: string; status: string; where: string }
export interface PlanDocInput {
  logo: string | null; brand: string; business: string | null; year: number; title: string; question: string; status: string; run: string | null; manager: string;
  summary: { verdict: string[]; tiles: Array<{ label: string; big: string; sub: string }>; moves: string[] };
  stand: { charts: DocChart[]; working: string[]; notWorking: string[]; notRead: string };
  strategy: { goal: string | null; how: string | null; initiatives: Array<{ title: string; what: string; why?: string | null; who: string; expected: string; status: string }>; gaps: string[]; working: string[]; consultant: string[]; changes: Array<{ title: string; was: string; now: string; why: string | null }> };
  days: { month: string; tasks: DocTask[]; notes: string[]; checks: string[] };
  forecast: Array<{ title: string; last: string; flat: string; plan: string | null; goal: string | null; from: string }>;
  budget: { rows: Array<{ plan: string | null; item: string; forWhat: string; when: string; monthly: string; total: string }>; monthly: string; total: string; toPrice: number; empty: string };
  review: { month: string | null; rows: Array<{ measure: string; forecast: string; actual: string; words: string }>; happened: string[]; changed: string[]; next: string[]; checkin: string };
}

export const DOC_SECTIONS: ReadonlyArray<string> = Object.freeze(["Summary", "Where you stand", "Strategy", "90 days", "Forecast", "Budget", "Monthly review"]);

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch] as string));
const list = (items: ReadonlyArray<string>, empty: string) => (items.length ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>` : `<p class="muted">${esc(empty)}</p>`);

/** One monthly series as an SVG bar chart (the numbers are the ones on screen, from Insights). PURE. */
export function docBars(c: DocChart): string {
  const W = 520, H = 150, L = 8, B = 20, T = 14;
  const vals = c.data.map((v) => v ?? 0);
  const max = Math.max(1, ...vals);
  const cw = (W - L * 2) / Math.max(1, vals.length);
  const bars = vals.map((v, i) => {
    const h = ((H - T - B) * v) / max, x = L + i * cw + cw * 0.18, w = cw * 0.64, y = H - B - h;
    return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${Math.max(h, 0).toFixed(1)}" rx="2" fill="#1B6FA0"/><text x="${(x + w / 2).toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" class="v">${esc(c.values[i] ?? "")}</text><text x="${(x + w / 2).toFixed(1)}" y="${H - 6}" text-anchor="middle">${esc(c.labels[i] ?? "")}</text>`;
  }).join("");
  return `<figure><figcaption>${esc(c.title)}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(c.title)}">${bars}</svg><div class="src">From ${esc(c.from)}</div></figure>`;
}

const CSS = `
@page{size:Letter;margin:16mm 15mm}
*{box-sizing:border-box}
body{font:11pt/1.5 Inter,"Segoe UI",system-ui,sans-serif;color:#0B1020;margin:0}
h1,h2,h3{font-family:Sora,"Segoe UI",system-ui,sans-serif;margin:0;letter-spacing:-.01em}
h1{font-size:26pt;line-height:1.15}
h2{font-size:17pt;border-bottom:2px solid #0F1630;padding-bottom:4pt;margin-bottom:10pt}
h3{font-size:11.5pt;margin:10pt 0 4pt}
p{margin:0 0 6pt}
.muted,.src{color:#576178}.src{font-size:8.5pt}
.cover{min-height:230mm;display:flex;flex-direction:column;justify-content:space-between}
.cover img{max-height:16mm;max-width:70mm;object-fit:contain;object-position:left}
.cover .brand{font:700 14pt Sora,"Segoe UI",sans-serif}
.eyebrow{font-size:8.5pt;font-weight:600;letter-spacing:.11em;text-transform:uppercase;color:#576178}
section{break-before:page}
.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:6pt;margin:8pt 0}
.tile{border:1px solid #E2E6F0;border-radius:6pt;padding:6pt 8pt}
.tile b{display:block;font:700 15pt Sora,"Segoe UI",sans-serif}
.tile span{font-size:8.5pt;color:#576178}
.verdict{font-size:12.5pt;line-height:1.55}
table{border-collapse:collapse;width:100%;font-size:9.5pt;margin:6pt 0}
th,td{text-align:left;padding:4pt 5pt;border-bottom:1px solid #E2E6F0;vertical-align:top}
th{font-size:8pt;text-transform:uppercase;letter-spacing:.05em;color:#576178}
td.r,th.r{text-align:right}
ul{margin:0 0 6pt;padding-left:14pt}
figure{margin:8pt 0;break-inside:avoid}
figcaption{font-weight:600;font-size:10pt;margin-bottom:2pt}
svg{width:100%;height:auto}svg text{font-size:9px;fill:#576178}svg text.v{fill:#0B1020;font-weight:600}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12pt}
.init{border:1px solid #E2E6F0;border-radius:6pt;padding:6pt 8pt;margin-bottom:5pt;break-inside:avoid}
.pill{display:inline-block;border-radius:99pt;background:#EEF1F8;color:#576178;font-size:8pt;font-weight:600;padding:0 6pt}
footer{margin-top:10pt;font-size:8pt;color:#576178}
`;

/** The whole client document as one HTML page: a cover, then the seven tabs, one a page. PURE. */
export function planDocumentHtml(d: PlanDocInput): string {
  const s: string[] = [];
  s.push(`<div class="cover"><div>${d.logo ? `<img src="${esc(d.logo)}" alt="${esc(d.brand)}">` : `<div class="brand">${esc(d.brand)}</div>`}</div>
    <div><div class="eyebrow">${esc(d.business || "")}</div><h1>${esc(d.title)}</h1><p class="muted" style="font-size:13pt;margin-top:6pt">${esc(d.question)}</p></div>
    <div class="muted">${esc([d.status, d.run ? `run ${d.run}` : null, d.manager].filter(Boolean).join(" · "))}<br>${esc(DOC_SECTIONS.join(" · "))}</div></div>`);
  s.push(`<section data-doc="summary"><h2>1. Summary</h2>${d.summary.verdict.map((v, i) => `<p class="${i === 0 ? "verdict" : ""}">${esc(v)}</p>`).join("") || `<p class="muted">Not written yet.</p>`}
    <div class="tiles">${d.summary.tiles.map((t) => `<div class="tile"><span>${esc(t.label)}</span><b>${esc(t.big)}</b><span>${esc(t.sub)}</span></div>`).join("")}</div>
    <h3>Top moves for the next 90 days</h3>${d.summary.moves.length ? `<ol>${d.summary.moves.map((m) => `<li>${esc(m)}</li>`).join("")}</ol>` : `<p class="muted">No moves yet.</p>`}</section>`);
  s.push(`<section data-doc="stand"><h2>2. Where you stand</h2>${d.stand.charts.map(docBars).join("") || `<p class="muted">Insights has not measured this plan's numbers yet.</p>`}
    <div class="two"><div><h3>Working</h3>${list(d.stand.working, "Nothing yet.")}</div><div><h3>Not working</h3>${list(d.stand.notWorking, "Nothing yet.")}</div></div>
    <p class="src">Not read this run: ${esc(d.stand.notRead)}</p></section>`);
  s.push(`<section data-doc="strategy"><h2>3. Strategy</h2>${d.strategy.goal ? `<p class="verdict"><b>The goal:</b> ${esc(d.strategy.goal)}</p>` : ""}${d.strategy.how ? `<p><b>How:</b> ${esc(d.strategy.how)}</p>` : ""}
    ${d.strategy.initiatives.map((i, n) => `<div class="init"><b>${n + 1}. ${esc(i.title)}</b> <span class="pill">${esc(i.status)}</span><br><span class="muted">What</span> ${esc(i.what)}<br>${i.why ? `<span class="muted">Why</span> ${esc(i.why)}<br>` : ""}<span class="muted">Who</span> ${esc(i.who)}<br><span class="muted">Expected</span> ${esc(i.expected)}</div>`).join("") || `<p class="muted">No initiatives yet.</p>`}
    ${d.strategy.gaps.length ? `<h3>Gaps it closes</h3>${list(d.strategy.gaps, "")}` : ""}${d.strategy.working.length ? `<h3>What's working</h3>${list(d.strategy.working, "")}` : ""}${d.strategy.consultant.length ? `<h3>Consultant work asked for</h3>${list(d.strategy.consultant, "")}` : ""}
    ${d.strategy.changes.length ? `<h3>Changes waiting for your yes</h3>${d.strategy.changes.map((x) => `<div class="init"><b>${esc(x.title)}</b><br><span class="muted">Was</span> ${esc(x.was)}<br><span class="muted">Now</span> ${esc(x.now)}${x.why ? `<br><span class="muted">Why</span> ${esc(x.why)}` : ""}</div>`).join("")}` : ""}</section>`);
  s.push(`<section data-doc="days"><h2>4. 90 days</h2><p class="muted">${esc(d.days.month)} · status comes from your plan's own records</p>
    ${d.days.tasks.length ? `<table><thead><tr><th>Task</th><th>Who</th><th>Where</th><th>Status</th></tr></thead><tbody>${d.days.tasks.map((t) => `<tr><td>${esc(t.title)}</td><td>${esc(t.who)}</td><td>${esc(t.where)}</td><td>${esc(t.status)}</td></tr>`).join("")}</tbody></table>` : `<p class="muted">No tasks yet.</p>`}
    ${list(d.days.notes, "")}${d.days.checks.length ? `<h3>Checked at month end</h3>${list(d.days.checks, "")}` : ""}</section>`);
  s.push(`<section data-doc="forecast"><h2>5. Forecast</h2>${d.forecast.length ? `<table><thead><tr><th>Measure</th><th class="r">Last month</th><th class="r">No change</th><th class="r">With the plan</th><th>Source</th></tr></thead><tbody>${d.forecast.map((f) => `<tr><td>${esc(f.title)}${f.goal ? `<br><span class="muted">${esc(f.goal)}</span>` : ""}</td><td class="r">${esc(f.last)}</td><td class="r">${esc(f.flat)}</td><td class="r">${esc(f.plan || "no goal set")}</td><td class="src">${esc(f.from)}</td></tr>`).join("")}</tbody></table>` : `<p class="muted">Nothing measured yet.</p>`}
    <p class="src">"No change" holds the last three months flat. "With the plan" is a straight line from there to your goal.</p></section>`);
  s.push(`<section data-doc="budget"><h2>6. Budget</h2>${d.budget.rows.length ? `<table><thead><tr>${d.budget.rows.some((r) => r.plan) ? "<th>Plan</th>" : ""}<th>Item</th><th>For</th><th>When</th><th class="r">A month</th><th class="r">Total</th></tr></thead><tbody>${d.budget.rows.map((r) => `<tr>${d.budget.rows.some((x) => x.plan) ? `<td>${esc(r.plan || "")}</td>` : ""}<td>${esc(r.item)}</td><td>${esc(r.forWhat)}</td><td>${esc(r.when)}</td><td class="r">${esc(r.monthly)}</td><td class="r">${esc(r.total)}</td></tr>`).join("")}</tbody></table><p><b>One total:</b> ${esc(d.budget.monthly)} a month, ${esc(d.budget.total)} in all; ${d.budget.toPrice} still to price.</p>` : `<p class="muted">${esc(d.budget.empty)}</p>`}</section>`);
  s.push(`<section data-doc="review"><h2>7. Monthly review${d.review.month ? `, ${esc(d.review.month)}` : ""}</h2>
    ${d.review.rows.length ? `<table><thead><tr><th>Measure</th><th class="r">Forecast</th><th class="r">Actual</th><th>On track?</th></tr></thead><tbody>${d.review.rows.map((r) => `<tr><td>${esc(r.measure)}</td><td class="r">${esc(r.forecast)}</td><td class="r"><b>${esc(r.actual)}</b></td><td>${esc(r.words)}</td></tr>`).join("")}</tbody></table>` : `<p class="muted">No month measured yet.</p>`}
    <div class="two"><div><h3>What happened</h3>${list(d.review.happened, "Nothing yet.")}<h3>What we changed</h3>${list(d.review.changed, "No decision recorded.")}</div><div><h3>Next month's focus</h3>${list(d.review.next, "Nothing yet.")}<p class="muted">${esc(d.review.checkin)}</p></div></div>
    <footer>${esc(d.brand)} · ${esc(d.title)} · ${esc(d.business || "")}</footer></section>`);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(d.title)}</title><style>${CSS}</style></head><body data-plan-document>${s.join("\n")}</body></html>`;
}

/** "2027-strategic-business-plan-summit-lawn" (the print dialog offers it as the file's name). PURE. */
export function planDocumentName(d: Pick<PlanDocInput, "title" | "business">): string {
  const slug = (x: string) => x.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return [slug(d.title), d.business ? slug(d.business) : ""].filter(Boolean).join("-");
}

/** Hand the document to the browser's print dialog (Save as PDF). Nothing is sent anywhere. */
export function printPlanDocument(d: PlanDocInput): void {
  if (typeof document === "undefined") return;
  document.querySelectorAll("iframe[data-plan-print]").forEach((n) => n.remove());
  const frame = document.createElement("iframe");
  frame.setAttribute("data-plan-print", "");
  frame.setAttribute("title", d.title);
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  frame.srcdoc = planDocumentHtml(d);
  frame.onload = () => {
    const w = frame.contentWindow;
    if (!w) return;
    try { w.document.title = planDocumentName(d); w.focus(); w.print(); } catch { /* the dialog was blocked: the document stays in the frame */ }
  };
  document.body.appendChild(frame);
}
