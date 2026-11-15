/**
 * ForgeReportCharts — the Reports dashboards' charts, drawn as inline SVG at
 * the size of their card (HESTIA Reports redesign, approved 13 Nov 2026). No
 * chart library and nothing from a CDN: each chart is the mockup's own drawing
 * (knowledge-base/walks/MOCKUP_HESTIA_REPORTS_2026-11-13.html), with the
 * page's color tokens (forgeReportsRules.ts REPORT_TOKENS_CSS), so light
 * and dark follow the page. Every mark carries its exact figure as a tooltip
 * (an SVG <title>), and a bar that filters the page says so.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { DashFormat } from '../../lib/forgeApi';
import { formatValue, spreadLabels, wrapLabel } from './forgeReportsRules';

const TONE: Record<string, string> = {
  d1: 'var(--fr-d1)', d2: 'var(--fr-d2)', d3: 'var(--fr-d3)', d4: 'var(--fr-d4)', cmp: 'var(--fr-cmp)',
  bad: 'var(--fr-down)', warn: 'var(--fr-amb)', neutral: 'var(--fr-d4)', good: 'var(--fr-up)',
};

/** The card's drawing area, measured, so a chart fills exactly the space it has. */
function useBox<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setBox({ w: Math.max(60, el.clientWidth), h: Math.max(40, el.clientHeight) });
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...box };
}

function Frame({ children }: { children: (w: number, h: number) => ReactNode }) {
  const { ref, w, h } = useBox<HTMLDivElement>();
  return (
    <div ref={ref} className="relative min-h-0 flex-1">
      {w > 0 && <svg width={w} height={h} className="absolute inset-0 block overflow-visible">{children(w, h)}</svg>}
    </div>
  );
}

const T = ({ x, y, children, anchor = 'start', fill = 'var(--fr-mut)', size = 10.5, weight }: {
  x: number; y: number; children: ReactNode; anchor?: 'start' | 'middle' | 'end'; fill?: string; size?: number; weight?: number;
}) => <text x={x} y={y} fontSize={size} fill={fill} textAnchor={anchor} fontWeight={weight}>{children}</text>;

const clip = (s: string, px: number) => {
  const n = Math.max(3, Math.floor(px / 6.2));
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
};

/**
 * A column's label in the room it has (its own band, never a neighbour's). The
 * age chart's "18 to 24" ran into "25 to 34" on a narrow card (15 Nov 2026), so a
 * range that does not fit reads "18-24" and "65 and over" reads "65+" before
 * anything is cut. The whole label is on the bar's hover.
 */
export const columnLabel = (s: string, room: number) => {
  if (s.length * 6.2 <= room) return s;
  const short = s.replace(/^(\d+) to (\d+)$/, '$1-$2').replace(/^(\d+) and (over|older|up)$/i, '$1+');
  /* Digits and a hyphen are narrower than letters (about 5.4 px at the axis size). */
  if (short !== s && short.length * 5.4 <= room) return short;
  return clip(short, room);
};

const nice = (v: number) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const m = v / p;
  return ([1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => m <= s) ?? 10) * p;
};

/** A KPI's last twelve months. `light` on the dark lead tile. */
export function Spark({ values, light = false }: { values: number[]; light?: boolean }) {
  if (!values || values.length < 2) return null;
  const w = 66;
  const h = 26;
  const mx = Math.max(...values);
  const mn = Math.min(...values);
  const r = mx - mn || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - mn) / r) * (h - 6)]);
  const color = light ? 'var(--fr-acc)' : 'var(--fr-d1)';
  const last = pts[pts.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
      <polyline points={pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')} fill="none" stroke={color} strokeWidth={1.6} strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={2.2} fill={color} />
    </svg>
  );
}

export function LineChart({ labels, long, series, format, shadeFrom }: {
  labels: string[]; long?: string[]; series: Array<{ name: string; tone?: string; values: Array<number | null>; dashed?: boolean }>;
  format: DashFormat; shadeFrom?: number;
}) {
  return (
    <Frame>
      {(W, H) => {
        const L = 44; const Rr = 46; const Tp = 8; const B = 16; const n = labels.length;
        const all = series.flatMap((s) => s.values.map((v) => Number(v ?? 0)));
        const mx = nice(Math.max(1, ...all) * 1.05);
        const x = (i: number) => L + (n > 1 ? (i * (W - L - Rr)) / (n - 1) : 0);
        const y = (v: number) => Tp + (1 - v / mx) * (H - Tp - B);
        const st = n > 1 ? (W - L - Rr) / (n - 1) : W - L - Rr;
        /* Each solid line's end label, moved apart so none overlaps another. */
        const ends = series.map((s) => (s.dashed ? null : Number(s.values[n - 1] ?? 0)));
        const solid = ends.map((v, i) => ({ v, i })).filter((e) => e.v !== null);
        const placed = spreadLabels(solid.map((e) => y(e.v as number) + 3), 12, Tp + 6, H - B);
        const labelY: Record<number, number> = {};
        solid.forEach((e, k) => { labelY[e.i] = placed[k]; });
        return (
          <>
            {shadeFrom !== undefined && shadeFrom >= 0 && (
              <rect x={x(shadeFrom) - st / 2} y={Tp} width={x(n - 1) - x(shadeFrom) + st} height={H - Tp - B} fill="var(--fr-accS)" opacity={0.7} />
            )}
            {[0, 0.5, 1].map((t) => (
              <g key={t}>
                <line x1={L} x2={W - Rr + 6} y1={y(mx * t)} y2={y(mx * t)} stroke="var(--fr-grid)" />
                <T x={L - 6} y={y(mx * t) + 3} anchor="end">{formatValue(mx * t, format)}</T>
              </g>
            ))}
            {labels.map((l, i) => ((W > 360 || i % 2 === 0) ? <T key={i} x={x(i)} y={H - 3} anchor="middle">{l}</T> : null))}
            {series.map((s, si) => {
              const vals = s.values.map((v) => Number(v ?? 0));
              const color = TONE[s.tone ?? 'd1'] ?? 'var(--fr-d1)';
              const lv = vals[n - 1];
              return (
                <g key={s.name}>
                  <polyline points={vals.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={color} strokeWidth={2}
                    strokeDasharray={s.dashed ? '4 3' : undefined} strokeLinejoin="round" />
                  {!s.dashed && (
                    <>
                      <circle cx={x(n - 1)} cy={y(lv)} r={3} fill={color} />
                      <T x={x(n - 1) + 6} y={labelY[si] ?? y(lv) + 3} fill="var(--fr-ink)" weight={600}>{formatValue(lv, format)}</T>
                    </>
                  )}
                </g>
              );
            })}
            {labels.map((l, i) => (
              <rect key={`h${i}`} x={x(i) - st / 2} y={Tp} width={st} height={H - Tp - B} fill="transparent">
                <title>{`${long?.[i] ?? l}\n${series.map((s) => `${s.name}: ${formatValue(Number(s.values[i] ?? 0), format, true)}`).join('\n')}`}</title>
              </rect>
            ))}
          </>
        );
      }}
    </Frame>
  );
}

export function HBars({ items, format, selected, onPick, keepOrder = false, labelWidth = 130 }: {
  items: Array<{ label: string; value: number; slice?: string | null }>; format: DashFormat;
  selected?: string; onPick?: (slice: string) => void; keepOrder?: boolean; labelWidth?: number;
}) {
  const list = keepOrder ? items : [...items].sort((a, b) => b.value - a.value);
  return (
    <Frame>
      {(W, H) => {
        const n = Math.max(1, list.length);
        const rh = Math.min(26, H / n);
        const bh = Math.min(14, rh * 0.62);
        const lw = Math.min(labelWidth, W * 0.4);
        const vw = 58;
        const mx = Math.max(1, ...list.map((i) => i.value));
        return list.map((it, i) => {
          const yy = i * rh + (rh - bh) / 2;
          const w = Math.max(2, ((W - lw - vw) * it.value) / mx);
          const pick = onPick && it.slice ? it.slice : null;
          const on = Boolean(selected) && it.slice === selected;
          const dim = Boolean(selected) && !on;
          return (
            <g key={it.label} opacity={dim ? 0.35 : 1} style={pick ? { cursor: 'pointer' } : undefined}
              onClick={pick ? () => onPick!(pick) : undefined} role={pick ? 'button' : undefined}
              aria-label={pick ? `Filter the page to ${it.label}` : undefined}>
              <title>{`${it.label}: ${formatValue(it.value, format, true)}${pick ? (on ? '\nClick again to clear' : '\nClick to filter the page') : ''}`}</title>
              <rect x={0} y={i * rh} width={W} height={rh} fill="transparent" />
              <T x={0} y={yy + bh / 2 + 4} fill="var(--fr-slate)" size={11.5}>{clip(it.label, lw - 8)}</T>
              <rect x={lw} y={yy} width={w} height={bh} rx={3} fill={on ? 'var(--fr-d2)' : 'var(--fr-d1)'} />
              <T x={lw + w + 5} y={yy + bh / 2 + 4} fill="var(--fr-ink)" weight={600}>{formatValue(it.value, format)}</T>
            </g>
          );
        });
      }}
    </Frame>
  );
}

export function Columns({ labels, series, format, shadeFrom }: {
  labels: string[]; series: Array<{ name: string; tone?: string; values: Array<number | null> }>; format: DashFormat; shadeFrom?: number;
}) {
  return (
    <Frame>
      {(W, H) => {
        const L = 38; const B = 16; const Tp = 12; const n = Math.max(1, labels.length); const k = series.length;
        const mx = nice(Math.max(1, ...series.flatMap((s) => s.values.map((v) => Number(v ?? 0)))) * 1.05);
        const band = (W - L) / n;
        const bw = Math.min(28, (band * 0.7) / k);
        return (
          <>
            {[0, 0.5, 1].map((t) => {
              const yy = Tp + (1 - t) * (H - Tp - B);
              return (
                <g key={t}>
                  <line x1={L} x2={W} y1={yy} y2={yy} stroke="var(--fr-grid)" />
                  <T x={L - 5} y={yy + 3} anchor="end">{formatValue(mx * t, format)}</T>
                </g>
              );
            })}
            {labels.map((l, i) => {
              const cx = L + band * i + band / 2;
              return (
                <g key={`${l}${i}`}>
                  {series.map((s, j) => {
                    const raw = s.values[i];
                    const v = Number(raw ?? 0);
                    const h = ((H - Tp - B) * v) / mx;
                    const xx = cx - (bw * k) / 2 + j * bw;
                    const dim = shadeFrom !== undefined && shadeFrom >= 0 && i < shadeFrom;
                    return (
                      <g key={s.name}>
                        <rect x={xx + 1} y={H - B - h} width={Math.max(1, bw - 2)} height={h} rx={2} fill={TONE[s.tone ?? 'd1']} opacity={dim ? 0.35 : 1}>
                          <title>{`${l}: ${raw === null ? 'Not shown (a small group)' : formatValue(v, format, true)}`}</title>
                        </rect>
                        {k === 1 && n <= 8 && <T x={xx + bw / 2} y={H - B - h - 3} anchor="middle" fill="var(--fr-ink)" size={10}>{raw === null ? '—' : formatValue(v, format)}</T>}
                      </g>
                    );
                  })}
                  {(n <= 8 || i % 2 === 0) && <T x={cx} y={H - 3} anchor="middle">{columnLabel(l, n <= 8 ? band : band * 2)}</T>}
                </g>
              );
            })}
          </>
        );
      }}
    </Frame>
  );
}

export function Donut({ parts, format }: { parts: Array<{ label: string; value: number }>; format: DashFormat }) {
  const tones = ['var(--fr-d1)', 'var(--fr-d2)', 'var(--fr-d3)', 'var(--fr-d4)', 'var(--fr-cmp)'];
  return (
    <Frame>
      {(W, H) => {
        /* A smaller ring, so the legend beside it has room for its names. */
        const r = Math.min(H / 2 - 4, W * 0.15, 52);
        const cx = r + 4;
        const cy = H / 2;
        const total = parts.reduce((s, p) => s + p.value, 0) || 1;
        let a = -Math.PI / 2;
        const P = (rr: number, an: number) => `${cx + rr * Math.cos(an)},${cy + rr * Math.sin(an)}`;
        const lx = cx + r + 10;
        const lh = Math.min(30, H / Math.max(1, parts.length));
        /* Each name wraps onto a second line rather than being cut. */
        const textPx = W - lx - 14 - 36;
        return (
          <>
            {parts.map((p, i) => {
              const a2 = a + (p.value / total) * Math.PI * 2 - (parts.length === 1 ? 0.0001 : 0);
              const lg = a2 - a > Math.PI ? 1 : 0;
              const ir = r * 0.6;
              const d = `M${P(r, a)} A${r},${r} 0 ${lg} 1 ${P(r, a2)} L${P(ir, a2)} A${ir},${ir} 0 ${lg} 0 ${P(ir, a)}Z`;
              a = a2;
              return (
                <path key={p.label} d={d} fill={tones[i % tones.length]} stroke="var(--fr-card)" strokeWidth={1.5}>
                  <title>{`${p.label}: ${formatValue(p.value, format, true)} (${Math.round((p.value / total) * 100)}%)`}</title>
                </path>
              );
            })}
            <T x={cx} y={cy + 2} anchor="middle" fill="var(--fr-ink)" weight={650} size={12}>{formatValue(total, format)}</T>
            <T x={cx} y={cy + 14} anchor="middle" size={9.5}>total</T>
            {parts.map((p, i) => {
              const yy = cy - (parts.length * lh) / 2 + i * lh + lh / 2;
              return (
                <g key={`l${p.label}`}>
                  <rect x={lx} y={yy - 5} width={9} height={9} rx={2} fill={tones[i % tones.length]} />
                  <text x={lx + 14} y={yy + 3 - (wrapLabel(p.label, textPx).length - 1) * 6} fontSize={11} fill="var(--fr-slate)">
                    {wrapLabel(p.label, textPx).map((line, li) => <tspan key={li} x={lx + 14} dy={li ? 12 : 0}>{line}</tspan>)}
                  </text>
                  <T x={W - 2} y={yy + 3} anchor="end" fill="var(--fr-ink)" weight={600} size={11.5}>{`${Math.round((p.value / total) * 100)}%`}</T>
                </g>
              );
            })}
          </>
        );
      }}
    </Frame>
  );
}

export function Funnel({ stages, format }: { stages: Array<{ label: string; value: number; count: number }>; format: DashFormat }) {
  const tones = ['var(--fr-d4)', 'var(--fr-d2)', 'var(--fr-d1)', 'var(--fr-d3)'];
  return (
    <Frame>
      {(W, H) => {
        const n = Math.max(1, stages.length);
        const rh = H / n;
        const bh = Math.min(22, rh * 0.7);
        const mx = Math.max(1, ...stages.map((s) => s.value));
        /* Names in their own column on the left, never inside a bar: a narrow
           bar cut "Awarded, not received" to "d, not re" (found clicking,
           13 Nov 2026). The bars are centered in the space between. */
        const lw = Math.min(160, W * 0.45);
        const cw = Math.max(20, W - lw - 58);
        return stages.map((s, i) => {
          const w = Math.max(6, (cw * s.value) / mx);
          const yy = i * rh + (rh - bh) / 2;
          return (
            <g key={s.label}>
              <title>{`${s.label}: ${formatValue(s.value, format, true)} on ${s.count} application${s.count === 1 ? '' : 's'}`}</title>
              <T x={0} y={yy + bh / 2 + 4} fill="var(--fr-slate)" size={11.5}>{clip(s.label, lw - 6)}</T>
              <rect x={lw + (cw - w) / 2} y={yy} width={w} height={bh} rx={4} fill={tones[i % tones.length]} />
              <T x={W - 2} y={yy + bh / 2 + 4} anchor="end" fill="var(--fr-ink)" weight={600} size={11.5}>{formatValue(s.value, format)}</T>
            </g>
          );
        });
      }}
    </Frame>
  );
}

export function Goal({ items }: { items: Array<{ label: string; value: number; goal: number }> }) {
  return (
    <Frame>
      {(W, H) => {
        const n = Math.max(1, items.length);
        const rh = Math.min(26, H / n);
        const bh = Math.min(12, rh * 0.55);
        const lw = Math.min(150, W * 0.4);
        const vw = 46;
        const mx = Math.max(1, ...items.map((i) => Math.max(i.value, i.goal)));
        const sc = (v: number) => ((W - lw - vw) * v) / mx;
        return items.map((it, i) => {
          const yy = i * rh + (rh - bh) / 2;
          const p = it.goal ? (it.value / it.goal) * 100 : 0;
          return (
            <g key={it.label}>
              <title>{`${it.label}\nRaised ${formatValue(it.value, 'money', true)} of ${formatValue(it.goal, 'money', true)} goal (${Math.round(p)}%)`}</title>
              <T x={0} y={yy + bh / 2 + 4} fill="var(--fr-slate)" size={11.5}>{clip(it.label, lw - 8)}</T>
              <rect x={lw} y={yy} width={sc(it.goal)} height={bh} rx={3} fill="var(--fr-grid)" />
              <rect x={lw} y={yy} width={Math.max(1, sc(it.value))} height={bh} rx={3} fill={p >= 100 ? 'var(--fr-d1)' : 'var(--fr-d3)'} />
              <line x1={lw + sc(it.goal)} x2={lw + sc(it.goal)} y1={yy - 3} y2={yy + bh + 3} stroke="var(--fr-ink)" strokeWidth={2} />
              <T x={lw + Math.max(sc(it.value), sc(it.goal)) + 5} y={yy + bh / 2 + 4} fill={p >= 100 ? 'var(--fr-up)' : 'var(--fr-ink)'} weight={600}>{`${Math.round(p)}%`}</T>
            </g>
          );
        });
      }}
    </Frame>
  );
}

export function Pairs({ items, names }: { items: Array<{ label: string; a: number; b: number }>; names: string[] }) {
  return (
    <Frame>
      {(W, H) => {
        const n = Math.max(1, items.length);
        const rh = H / n;
        const bh = Math.min(8, rh * 0.32);
        const lw = Math.min(180, W * 0.38);
        const mx = Math.max(1, ...items.map((i) => i.a));
        const sc = (v: number) => ((W - lw - 52) * v) / mx;
        return items.map((it, i) => {
          const yy = i * rh + rh / 2;
          return (
            <g key={it.label}>
              <title>{`${it.label}\n${names[0]} ${formatValue(it.a, 'money', true)}\n${names[1]} ${formatValue(it.b, 'money', true)}\nStill to come ${formatValue(it.a - it.b, 'money', true)}`}</title>
              <rect x={0} y={i * rh} width={W} height={rh} fill="transparent" />
              <T x={0} y={yy + 4} fill="var(--fr-slate)" size={11.5}>{clip(it.label, lw - 8)}</T>
              <rect x={lw} y={yy - bh - 1} width={Math.max(1, sc(it.a))} height={bh} rx={2} fill="var(--fr-d2)" />
              <rect x={lw} y={yy + 1} width={Math.max(1, sc(it.b))} height={bh} rx={2} fill="var(--fr-d1)" />
              <T x={lw + sc(it.a) + 5} y={yy + 3} fill="var(--fr-ink)" weight={600}>{formatValue(it.a, 'money')}</T>
            </g>
          );
        });
      }}
    </Frame>
  );
}

const dayNum = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));

export function Timeline({ today, items }: { today: string; items: Array<{ label: string; due: string; words: string; tone: string }> }) {
  return (
    <Frame>
      {(W, H) => {
        const days = items.map((i) => dayNum(i.due));
        const t0 = Math.min(dayNum(today), ...days) - 15 * 86400000;
        const t1 = Math.max(dayNum(today) + 60 * 86400000, ...days) + 15 * 86400000;
        const X = (t: number) => 8 + ((W - 16) * (t - t0)) / (t1 - t0);
        const ax = H - 18;
        const lh = Math.min(22, (ax - 18) / Math.max(1, items.length));
        const ticks: number[] = [];
        const s = new Date(t0);
        for (let m = new Date(Date.UTC(s.getUTCFullYear(), s.getUTCMonth() + 1, 1)); m.getTime() < t1; m = new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth() + 2, 1))) ticks.push(m.getTime());
        const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return (
          <>
            <line x1={8} x2={W - 8} y1={ax} y2={ax} stroke="var(--fr-line)" />
            {ticks.map((t) => <T key={t} x={X(t)} y={H - 3} anchor="middle">{MON[new Date(t).getUTCMonth()]}</T>)}
            <line x1={X(dayNum(today))} x2={X(dayNum(today))} y1={4} y2={ax} stroke="var(--fr-acc)" strokeDasharray="3 3" />
            <T x={X(dayNum(today)) + 4} y={12} fill="var(--fr-accT)" size={10}>Today</T>
            {items.map((it, i) => {
              const xx = X(dayNum(it.due));
              const yy = 18 + i * lh + lh / 2;
              const left = xx > W * 0.6;
              const c = TONE[it.tone] ?? 'var(--fr-d2)';
              return (
                <g key={`${it.label}${it.due}${i}`}>
                  <title>{`${it.label}\n${it.words}`}</title>
                  <line x1={xx} x2={xx} y1={yy} y2={ax} stroke={c} opacity={0.35} />
                  <circle cx={xx} cy={yy} r={5} fill={c} />
                  <T x={left ? xx - 9 : xx + 9} y={yy + 4} anchor={left ? 'end' : 'start'} fill="var(--fr-ink)" size={11}>{clip(it.label, left ? xx - 20 : W - xx - 20)}</T>
                </g>
              );
            })}
          </>
        );
      }}
    </Frame>
  );
}

export function MiniList({ items }: { items: Array<{ text: string; right: string; tone: string }> }) {
  return (
    <div className="mt-1 min-h-0 flex-1 overflow-hidden">
      {items.map((r, i) => (
        <div key={`${r.text}${i}`} className="flex items-center gap-2 border-b border-[color:var(--fr-grid)] py-1 text-xs last:border-b-0">
          <i className="h-[7px] w-[7px] shrink-0 rounded-full" style={{ background: TONE[r.tone] ?? 'var(--fr-d4)' }} />
          <span className="min-w-0 flex-1 truncate text-[color:var(--fr-ink)]">{r.text}</span>
          <em className="whitespace-nowrap not-italic text-[color:var(--fr-slate)]">{r.right}</em>
        </div>
      ))}
    </div>
  );
}
