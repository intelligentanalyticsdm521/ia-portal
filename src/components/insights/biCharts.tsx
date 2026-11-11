// biCharts — the inline SVG charts of the Insights BI pages (v2, approved by
// Brandon 11 Nov 2026; drawn as on knowledge-base/walks/MOCKUP_INSIGHTS_BI_v2_2026-11-11.html).
//
// Each chart draws at the exact size of its tile (Measured), so a one-screen
// page never stretches text. Hover text is a `data-tip` attribute ("Title|line|line"),
// read by the page's one tooltip. A mark that filters the page takes `onPick`.
// Real series only: a missing month is a gap, never a guessed value.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { ValueFormat } from "../../analytics/scoring";
import { fmtValue } from "../../analytics/insightsBI";
import { DELTA_COLORS, INSIGHT_COLORS } from "../../config/chartPalette";

const GRID = "#E9ECF3";
const AXIS = "#7A8397";
const INK = "#0B1020";
const MUTED = "#5A6478";

/** A box that tells its child its size. Before it is measured (and on the server) it reports a sensible default. */
export function Measured({ className = "", children, fallback = { w: 360, h: 200 } }: { className?: string; children: (w: number, h: number) => ReactNode; fallback?: { w: number; h: number } }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 8 && r.height > 8) setSize((s) => (s && Math.abs(s.w - r.width) < 1 && Math.abs(s.h - r.height) < 1 ? s : { w: Math.floor(r.width), h: Math.floor(r.height) }));
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // In the browser nothing draws until the box is measured (no flash at the wrong size); on the server the default size draws.
  const server = typeof window === "undefined";
  const s = size || (server ? fallback : null);
  return <div ref={ref} className={`relative min-h-0 min-w-0 overflow-hidden ${className}`}>{s ? children(s.w, s.h) : null}</div>;
}

const clip = (s: string, px: number, cw = 6.3) => {
  const n = Math.max(3, Math.floor(px / cw));
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
};

function ticks(mn: number, mx: number, n: number): number[] {
  const raw = (mx - mn) / n || 1;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const st = ([1, 2, 2.5, 5, 10].find((s) => s * mag >= raw) || 10) * mag;
  const out: number[] = [];
  for (let v = Math.floor(mn / st) * st; v < mx + st * 0.999; v += st) out.push(+v.toFixed(6));
  return out;
}

const tipOf = (lines: Array<string | null | undefined>) => lines.filter(Boolean).join("|");

// ── line ────────────────────────────────────────────────────────────────────

export interface LineSeries { name: string; color: string; data: Array<number | null>; thin?: boolean; dash?: boolean; wash?: boolean; noDot?: boolean }

export function LineChart({ W, H, labels, long, series, fmt, band, split, hl, flags, bare }: {
  W: number; H: number; labels: string[]; long?: string[]; series: LineSeries[]; fmt: ValueFormat;
  band?: Array<[number, number] | null>; split?: number; hl?: [number, number]; flags?: number[]; bare?: boolean;
}) {
  const L = bare ? 4 : 42, R = 10, T = 8, B = bare ? 4 : 19, n = labels.length;
  const all: number[] = [];
  series.forEach((s) => s.data.forEach((v) => { if (v != null && isFinite(v)) all.push(v); }));
  (band || []).forEach((b) => { if (b) all.push(b[0], b[1]); });
  if (!all.length || n < 1) return <Empty W={W} H={H} />;
  let mx = Math.max(...all), mn = Math.min(...all);
  if (mn >= 0 && mn < mx * 0.6 && !bare) mn = 0;
  else { const pd = (mx - mn) * 0.15 || Math.abs(mx) * 0.05 || 1; mn = mn >= 0 ? Math.max(0, mn - pd) : mn - pd; }
  mx += (mx - mn) * 0.1 || 1;
  let tk: number[] = [];
  if (!bare) { tk = ticks(mn, mx, 3); mn = tk[0]; mx = tk[tk.length - 1]; }
  const x = (i: number) => L + (W - L - R) * (n === 1 ? 0.5 : i / (n - 1));
  const y = (v: number) => T + (H - T - B) * (1 - (v - mn) / (mx - mn || 1));
  const step = n > 1 ? (W - L - R) / (n - 1) : W - L - R;
  const every = Math.ceil(n / Math.max(2, Math.floor((W - L - R) / 46)));
  const path = (d: Array<number | null>) => {
    let s = "", pen = false;
    d.forEach((v, i) => { if (v == null || !isFinite(v)) { pen = false; return; } s += `${pen ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`; pen = true; });
    return s;
  };
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={series.map((s) => s.name).join(", ")} className="block overflow-visible">
      {hl && n > 1 && <rect x={Math.max(L, x(hl[0]) - step / 2)} y={T - 4} width={Math.min(W - R + 6, x(hl[1]) + step / 2) - Math.max(L, x(hl[0]) - step / 2)} height={H - T - B + 4} rx={4} fill="#F4F1FC" />}
      {tk.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R + 6} y1={y(t)} y2={y(t)} stroke={GRID} />
          <text x={L - 6} y={y(t) + 3.5} textAnchor="end" fontSize={10.5} fill={AXIS}>{fmtValue(t, fmt)}</text>
        </g>
      ))}
      {!bare && labels.map((l, i) => ((n - 1 - i) % every === 0 ? <text key={i} x={x(i)} y={H - 4} textAnchor="middle" fontSize={10.5} fill={AXIS}>{l}</text> : null))}
      {split != null && <g><line x1={x(split)} x2={x(split)} y1={T - 4} y2={H - B} stroke="#C9CFDD" /><text x={x(split) + 5} y={T + 5} fontSize={10.5} fill={AXIS}>Projected</text></g>}
      {band && (() => {
        const up: string[] = [], dn: string[] = [];
        band.forEach((b, i) => { if (b) { up.push(`${x(i)},${y(b[1])}`); dn.unshift(`${x(i)},${y(b[0])}`); } });
        return up.length ? <polygon points={[...up, ...dn].join(" ")} fill={series[0]?.color} opacity={0.13} /> : null;
      })()}
      {series.map((s, si) => {
        const d = path(s.data);
        if (!d) return null;
        let first = -1, last = -1;
        s.data.forEach((v, i) => { if (v != null && isFinite(v)) { if (first < 0) first = i; last = i; } });
        return (
          <g key={si}>
            {s.wash && <path d={`${d}L${x(last)} ${H - B}L${x(first)} ${H - B}Z`} fill={s.color} opacity={0.1} />}
            <path d={d} fill="none" stroke={s.color} strokeWidth={s.thin ? 1.5 : 2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash ? "5 4" : undefined} />
            {!s.thin && !s.noDot && last >= 0 && <circle cx={x(last)} cy={y(s.data[last]!)} r={4} fill={s.color} stroke="#fff" strokeWidth={2} />}
          </g>
        );
      })}
      {(flags || []).map((i) => {
        const v = series[0]?.data[i];
        return v == null ? null : <circle key={`f${i}`} cx={x(i)} cy={y(v)} r={5.5} fill={INSIGHT_COLORS.focusFill} stroke="#fff" strokeWidth={2} data-tip={tipOf([long?.[i] || labels[i], `Unusual: ${fmtValue(v, fmt)}`, "Outside the normal range for this number"])} />;
      })}
      {!bare && labels.map((_, i) => {
        const rows = series.filter((s) => s.data[i] != null).map((s) => `${s.name}: ${fmtValue(s.data[i], fmt)}`);
        const b = band?.[i];
        if (b && b[0] !== b[1]) rows.push(`Likely range ${fmtValue(b[0], fmt)} to ${fmtValue(b[1], fmt)}`);
        return <rect key={`h${i}`} x={x(i) - step / 2} y={0} width={Math.max(4, step)} height={H - B} fill="transparent" className="hover:fill-[rgba(139,61,255,0.06)]" data-tip={rows.length ? tipOf([long?.[i] || labels[i], ...rows]) : undefined} />;
      })}
    </svg>
  );
}

function Empty({ W, H, text = "No data for this period yet." }: { W: number; H: number; text?: string }) {
  return <div style={{ width: W, height: H }} className="flex items-center justify-center text-xs text-slate-400">{text}</div>;
}

// ── horizontal bars ─────────────────────────────────────────────────────────

export interface BarItem { name: string; v: number; pv?: number | null; color?: string; dot?: string; tip?: string; selected?: boolean; dimmed?: boolean; onPick?: () => void; onOpen?: () => void; openLabel?: string }

export function BarList({ W, H, items, fmt, color, labelWidth = 150 }: { W: number; H: number; items: BarItem[]; fmt: ValueFormat; color: string; labelWidth?: number }) {
  if (!items.length) return <Empty W={W} H={H} />;
  const open = items.some((i) => i.onOpen);
  const n = items.length, rh = Math.min(34, H / n), LW = Math.min(labelWidth, W * 0.42), VW = open ? 64 : 50, bx = LW + 8, bw = Math.max(20, W - bx - VW);
  const mx = Math.max(...items.map((i) => Math.max(i.v, i.pv || 0))) * 1.02 || 1, th = Math.max(6, Math.min(14, rh - 12));
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" className="block overflow-visible">
      {items.map((it, i) => {
        const cy = rh * i + rh / 2, w = Math.max(2, (bw * Math.max(0, it.v)) / mx);
        return (
          <g key={`${it.name}:${i}`} opacity={it.dimmed ? 0.25 : 1} data-tip={it.tip} onClick={it.onPick} className={it.onPick ? "cursor-pointer hover:opacity-80" : undefined}
            role={it.onPick ? "button" : undefined} aria-pressed={it.onPick ? !!it.selected : undefined} aria-label={it.onPick ? `Filter to ${it.name}` : undefined} data-bi-pick={it.onPick ? it.name : undefined}>
            <rect x={0} y={rh * i} width={W - (open ? 18 : 0)} height={rh} fill={it.selected ? "rgba(139,61,255,0.07)" : "transparent"} />
            {it.dot && <circle cx={5} cy={cy} r={4} fill={it.dot} />}
            <text x={it.dot ? 15 : 0} y={cy + 4} fontSize={11.5} fill={INK} fontWeight={it.selected ? 650 : 400}>{clip(it.name, LW - (it.dot ? 15 : 0))}</text>
            <path d={`M${bx} ${cy - th / 2}h${Math.max(0, w - 3)}a3 3 0 0 1 3 3v${th - 6}a3 3 0 0 1-3 3h-${Math.max(0, w - 3)}z`} fill={it.color || color} />
            {it.pv != null && isFinite(it.pv) && <rect x={bx + (bw * Math.max(0, it.pv)) / mx - 1} y={cy - th / 2 - 3} width={2} height={th + 6} fill="#8A93A6" />}
            <text x={W - (open ? 20 : 0)} y={cy + 4} textAnchor="end" fontSize={11.5} fontWeight={600} fill={INK}>{fmtValue(it.v, fmt)}</text>
          </g>
        );
      })}
      {items.map((it, i) => (it.onOpen ? (
        <text key={`o${i}`} x={W - 7} y={rh * i + rh / 2 + 5} textAnchor="middle" fontSize={15} fontWeight={600} fill="currentColor" className="cursor-pointer" onClick={(e) => { e.stopPropagation(); it.onOpen!(); }} role="link" aria-label={it.openLabel || `Open ${it.name}`} data-tip={it.openLabel || `Open ${it.name}`}>›</text>
      ) : null))}
    </svg>
  );
}

// ── donut ───────────────────────────────────────────────────────────────────

export function Donut({ W, H, items, fmt, center = "total" }: { W: number; H: number; items: BarItem[]; fmt: ValueFormat; center?: string }) {
  const tot = items.reduce((s, i) => s + Math.max(0, i.v), 0);
  if (!items.length || tot <= 0) return <Empty W={W} H={H} />;
  const r = Math.max(28, Math.min(H / 2 - 2, W * 0.24)), cx = r + 2, cy = H / 2, ri = r * 0.64;
  let a0 = -Math.PI / 2;
  const p = (a: number, rr: number) => `${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" className="block overflow-visible">
      {items.map((it, i) => {
        const fr = Math.max(0, it.v) / tot, a1 = a0 + fr * Math.PI * 2, g = items.length > 1 ? 0.025 : 0, lg = fr > 0.5 ? 1 : 0;
        const d = fr >= 0.999 ? `M${p(0, r)}A${r} ${r} 0 1 1 ${p(Math.PI, r)}A${r} ${r} 0 1 1 ${p(0, r)}M${p(0, ri)}A${ri} ${ri} 0 1 0 ${p(Math.PI, ri)}A${ri} ${ri} 0 1 0 ${p(0, ri)}Z`
          : `M${p(a0 + g, r)}A${r} ${r} 0 ${lg} 1 ${p(a1 - g, r)}L${p(a1 - g, ri)}A${ri} ${ri} 0 ${lg} 0 ${p(a0 + g, ri)}Z`;
        a0 = a1;
        const ly = cy - (items.length - 1) * 11 + i * 22, lx = cx + r + 14;
        return (
          <g key={it.name} opacity={it.dimmed ? 0.25 : 1} onClick={it.onPick} className={it.onPick ? "cursor-pointer" : undefined} data-tip={it.tip} data-bi-pick={it.onPick ? it.name : undefined}
            role={it.onPick ? "button" : undefined} aria-pressed={it.onPick ? !!it.selected : undefined}>
            <path d={d} fill={it.color} fillRule="evenodd" />
            <rect x={lx} y={ly - 5} width={10} height={10} rx={2} fill={it.color} />
            <text x={lx + 16} y={ly + 4} fontSize={11.5} fill={INK} fontWeight={it.selected ? 650 : 400}>{clip(it.name, W - lx - 56)}</text>
            <text x={W} y={ly + 4} textAnchor="end" fontSize={11.5} fontWeight={600} fill={INK}>{((Math.max(0, it.v) / tot) * 100).toFixed(0)}%</text>
          </g>
        );
      })}
      <text x={cx} y={cy + 1} textAnchor="middle" fontSize={15} fontWeight={650} fill={INK}>{fmtValue(tot, fmt)}</text>
      <text x={cx} y={cy + 15} textAnchor="middle" fontSize={10.5} fill={AXIS}>{center}</text>
    </svg>
  );
}

// ── funnel ──────────────────────────────────────────────────────────────────

export function Funnel({ W, H, steps, color, fmt = "number" }: { W: number; H: number; steps: Array<{ name: string; v: number }>; color: string; fmt?: ValueFormat }) {
  if (steps.length < 2 || !(steps[0].v > 0)) return <Empty W={W} H={H} />;
  const n = steps.length, rh = Math.min(40, H / n), LW = Math.min(120, W * 0.34), VW = 96, bw = Math.max(20, W - LW - VW - 8), mx = Math.sqrt(steps[0].v), th = Math.max(10, Math.min(22, rh - 8));
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" className="block overflow-visible">
      {steps.map((it, i) => {
        const cy = rh * i + rh / 2, w = Math.max(6, (bw * Math.sqrt(Math.max(0, it.v))) / mx), x0 = LW + 8 + (bw - w) / 2;
        const pct = i && steps[i - 1].v ? (it.v / steps[i - 1].v) * 100 : null;
        const next = steps[i + 1];
        const nw = next ? Math.max(6, (bw * Math.sqrt(Math.max(0, next.v))) / mx) : 0, nx = LW + 8 + (bw - nw) / 2;
        return (
          <g key={it.name} data-tip={tipOf([it.name, fmtValue(it.v, fmt), pct != null ? `${pct.toFixed(1)}% of ${steps[i - 1].name.toLowerCase()}` : null])}>
            <text x={0} y={cy + 4} fontSize={11.5} fill={INK}>{clip(it.name, LW)}</text>
            <rect x={x0} y={cy - th / 2} width={w} height={th} rx={3} fill={color} opacity={1 - i * 0.17} />
            {next && <polygon points={`${x0},${cy + th / 2} ${x0 + w},${cy + th / 2} ${nx + nw},${cy + rh - th / 2} ${nx},${cy + rh - th / 2}`} fill={color} opacity={0.1} />}
            <text x={W - 48} y={cy + 4} textAnchor="end" fontSize={11.5} fontWeight={600} fill={INK}>{fmtValue(it.v, fmt)}</text>
            <text x={W} y={cy + 4} textAnchor="end" fontSize={11} fill={pct != null ? MUTED : AXIS}>{pct != null ? `${pct < 10 ? pct.toFixed(1) : pct.toFixed(0)}%` : "of prior"}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── stacked columns, one per month ──────────────────────────────────────────

export interface ColumnStack { name: string; color: string; data: Array<number | null>; selected?: boolean; dimmed?: boolean; onPick?: () => void }

export function Columns({ W, H, labels, long, stacks, fmt, hl }: { W: number; H: number; labels: string[]; long?: string[]; stacks: ColumnStack[]; fmt: ValueFormat; hl?: [number, number] }) {
  const n = labels.length;
  const tot = labels.map((_, i) => stacks.reduce((s, st) => s + Math.max(0, st.data[i] ?? 0), 0));
  if (!n || !tot.some((t) => t > 0)) return <Empty W={W} H={H} />;
  const L = 42, R = 4, T = 8, B = 19;
  const tk = ticks(0, Math.max(...tot) * 1.05, 3), mx = tk[tk.length - 1] || 1;
  const y = (v: number) => T + (H - T - B) * (1 - v / mx), slot = (W - L - R) / n, bw = Math.min(22, slot * 0.62);
  const every = Math.ceil(n / Math.max(2, Math.floor((W - L - R) / 40)));
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" className="block overflow-visible">
      {hl && <rect x={L + slot * hl[0]} y={T - 4} width={slot * (hl[1] - hl[0] + 1)} height={H - T - B + 4} rx={4} fill="#F4F1FC" />}
      {tk.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={GRID} /><text x={L - 6} y={y(t) + 3.5} textAnchor="end" fontSize={10.5} fill={AXIS}>{fmtValue(t, fmt)}</text></g>)}
      {labels.map((l, i) => {
        const cx = L + slot * i + slot / 2;
        let acc = 0;
        return (
          <g key={i}>
            {(n - 1 - i) % every === 0 && <text x={cx} y={H - 4} textAnchor="middle" fontSize={10.5} fill={AXIS}>{l}</text>}
            {stacks.map((st, j) => {
              const v = Math.max(0, st.data[i] ?? 0), y1 = y(acc + v), top = j === stacks.length - 1, h = Math.max(0, y(acc) - y1 - (top ? 0 : 1.5));
              acc += v;
              if (h <= 0) return null;
              const r = top ? Math.min(3, h) : 0;
              return <path key={j} opacity={st.dimmed ? 0.25 : 1} onClick={st.onPick} className={st.onPick ? "cursor-pointer" : undefined}
                d={`M${cx - bw / 2} ${y1 + h}v-${h - r}a${r} ${r} 0 0 1 ${r}-${r}h${bw - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - r}z`} fill={st.color}
                data-tip={tipOf([st.name, `${long?.[i] || l}: ${fmtValue(st.data[i], fmt)}`])} />;
            })}
          </g>
        );
      })}
    </svg>
  );
}

// ── movers: diverging bars of change ────────────────────────────────────────

export function Movers({ W, H, items }: { W: number; H: number; items: Array<{ label: string; changePct: number; good: boolean; tip?: string; onOpen?: () => void; text?: string }> }) {
  if (!items.length) return <Empty W={W} H={H} text="Nothing moved enough to show." />;
  const n = items.length, rh = Math.min(30, H / n), LW = Math.min(128, W * 0.44), PW = 46, half = Math.max(12, (W - LW - 8 - PW * 2) / 2), cx = LW + 8 + PW + half;
  const mx = Math.max(...items.map((i) => Math.abs(i.changePct))) || 1, th = Math.max(6, Math.min(12, rh - 12));
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" className="block overflow-visible">
      <line x1={cx} x2={cx} y1={2} y2={rh * n - 2} stroke="#D5DAE6" />
      {items.map((it, i) => {
        const cy = rh * i + rh / 2, w = Math.max(2, (half * Math.abs(it.changePct)) / mx), pos = it.changePct >= 0;
        const txt = it.text ?? `${pos ? "+" : "-"}${Math.abs(it.changePct) < 10 ? Math.abs(it.changePct).toFixed(1) : Math.abs(it.changePct).toFixed(0)}%`;
        return (
          <g key={`${it.label}:${i}`} data-tip={it.tip} onClick={it.onOpen} className={it.onOpen ? "cursor-pointer hover:opacity-80" : undefined} role={it.onOpen ? "link" : undefined}>
            <rect x={0} y={rh * i} width={W} height={rh} fill="transparent" />
            <text x={0} y={cy + 4} fontSize={11.5} fill={INK}>{clip(it.label, LW)}</text>
            <rect x={pos ? cx : cx - w} y={cy - th / 2} width={w} height={th} rx={2.5} fill={it.good ? DELTA_COLORS.up : DELTA_COLORS.down} />
            <text x={pos ? cx + w + 5 : cx - w - 5} y={cy + 4} textAnchor={pos ? "start" : "end"} fontSize={11.5} fontWeight={600} fill={INK}>{txt}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── bullet: now against a target ────────────────────────────────────────────

export function Bullet({ W, H, items, color, soft }: { W: number; H: number; items: Array<{ name: string; v: number; target: number; fmt: ValueFormat }>; color: string; soft: string }) {
  if (!items.length) return <Empty W={W} H={H} />;
  const n = items.length, rh = Math.min(36, H / n), LW = Math.min(140, W * 0.42), VW = 44, bx = LW + 8, bw = Math.max(20, W - bx - VW), th = Math.max(6, Math.min(12, rh - 14));
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" className="block overflow-visible">
      {items.map((it, i) => {
        const cy = rh * i + rh / 2, ok = it.v >= it.target;
        return (
          <g key={it.name} data-tip={tipOf([it.name, `${fmtValue(it.v, it.fmt)}, target ${fmtValue(it.target, it.fmt)}`, ok ? "On target" : "Below target"])}>
            <text x={0} y={cy + 4} fontSize={11.5} fill={INK}>{clip(it.name, LW)}</text>
            <rect x={bx} y={cy - th / 2} width={bw} height={th} rx={3} fill={soft} />
            <rect x={bx} y={cy - th / 2} width={(bw * Math.min(Math.max(it.v, 0), 100)) / 100} height={th} rx={3} fill={color} />
            <rect x={bx + (bw * it.target) / 100 - 1} y={cy - th / 2 - 4} width={2} height={th + 8} fill={INK} />
            <text x={W} y={cy + 4} textAnchor="end" fontSize={11.5} fontWeight={600} fill={INK}>{fmtValue(it.v, it.fmt)}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── sparkline ───────────────────────────────────────────────────────────────

export function Spark({ data, color, w = 84, h = 30 }: { data: Array<number | null>; color: string; w?: number; h?: number }) {
  const pts = data.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] != null && isFinite(p[1]));
  if (pts.length < 2) return <svg width={w} height={h} aria-hidden="true" />;
  const vs = pts.map((p) => p[1]), mx = Math.max(...vs), mn = Math.min(...vs);
  const x = (i: number) => 2 + ((w - 8) * i) / Math.max(1, data.length - 1), y = (v: number) => 3 + (h - 6) * (1 - (v - mn) / (mx - mn || 1));
  const d = pts.map((p, k) => `${k ? "L" : "M"}${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join("");
  const last = pts[pts.length - 1];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="block">
      <path d={`${d}L${x(last[0])} ${h}L${x(pts[0][0])} ${h}Z`} fill={color} opacity={0.12} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      <circle cx={x(last[0])} cy={y(last[1])} r={2.6} fill={color} />
    </svg>
  );
}
