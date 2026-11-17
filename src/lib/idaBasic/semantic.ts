// idaBasic/semantic.ts - IDA Basic's meaning layer: latent semantic analysis (LSA) over
// the How To sections, built in this process, no outside service and no model file
// (Brandon, 16 Nov 2026: "I don't want my AI to run off other AI. I want it to become the AI").
//
// Words that keep showing up in the same sections mean related things here ("payout",
// "bank", "deposit"; "expired", "reconnect", "sign in"). LSA finds those directions:
//
//   1. the term-section matrix A (D sections x T terms), log tf times idf, rows unit length
//   2. the k strongest directions of A Aᵀ (D x D, symmetric), by block power iteration
//      with Gram-Schmidt: A = U Σ Vᵀ, so a section sits at U_i Σ in the meaning space
//   3. a question q folds in as (A q)ᵀ U Σ⁻¹ (the same space), and is compared to every
//      section by cosine
//
// The engine (engine.ts retrieve) adds the cosine to BM25 (hybrid retrieval), so a
// question that shares meaning but not words with a section can still find it.
// Built once, the first time it is asked (about 100 ms for ~300 sections in Node).
//
// PURE: no React, no fetch.

import type { Corpus } from "./corpus";

export interface SemanticSpace {
  k: number;
  /** Section coordinates U_i Σ, unit length (D x k, row major). */
  docs: Float64Array;
  /** U (D x k), for folding a question in. */
  u: Float64Array;
  sigma: Float64Array;
  /** Each section's term weights (the rows of A). */
  rows: Array<Map<string, number>>;
  idf: Map<string, number>;
  buildMs: number;
}

export const SEMANTIC_K = 64;
const ITERATIONS = 40;

const cache = new WeakMap<Corpus, SemanticSpace>();

function unitRows(corpus: Corpus): { rows: Array<Map<string, number>>; idf: Map<string, number> } {
  const N = corpus.docs.length;
  const idf = new Map<string, number>();
  for (const [t, n] of corpus.df) idf.set(t, Math.log((N + 1) / (n + 0.5)));
  const rows = corpus.docs.map((d) => {
    const r = new Map<string, number>();
    let norm = 0;
    for (const [t, f] of d.tf) {
      // Word pairs (text.ts pairs) are for the word search only: the meaning space is words and concepts.
      if (t.startsWith("~")) continue;
      const w = (1 + Math.log(f)) * (idf.get(t) || 0);
      if (w <= 0) continue;
      r.set(t, w);
      norm += w * w;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [t, w] of r) r.set(t, w / norm);
    return r;
  });
  return { rows, idf };
}

function dot(a: Map<string, number>, b: Map<string, number>): number {
  const [s, l] = a.size < b.size ? [a, b] : [b, a];
  let x = 0;
  for (const [t, w] of s) { const v = l.get(t); if (v) x += w * v; }
  return x;
}

/** The meaning space for a corpus (built once). */
export function semanticSpace(corpus: Corpus, k = SEMANTIC_K): SemanticSpace {
  const hit = cache.get(corpus);
  if (hit) return hit;
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const { rows, idf } = unitRows(corpus);
  const D = rows.length;
  const K = Math.min(k, D);
  // G = A Aᵀ (D x D).
  const G = new Float64Array(D * D);
  for (let i = 0; i < D; i++) for (let j = i; j < D; j++) { const v = dot(rows[i], rows[j]); G[i * D + j] = v; G[j * D + i] = v; }
  // Block power iteration: Q (D x K) -> orth(G Q).
  let Q = new Float64Array(D * K);
  let seed = 7;
  const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff - 0.5; };
  for (let i = 0; i < D * K; i++) Q[i] = rand();
  const orth = (M: Float64Array) => {
    for (let c = 0; c < K; c++) {
      for (let p = 0; p < c; p++) {
        let d = 0;
        for (let r = 0; r < D; r++) d += M[r * K + c] * M[r * K + p];
        for (let r = 0; r < D; r++) M[r * K + c] -= d * M[r * K + p];
      }
      let n = 0;
      for (let r = 0; r < D; r++) n += M[r * K + c] * M[r * K + c];
      n = Math.sqrt(n) || 1;
      for (let r = 0; r < D; r++) M[r * K + c] /= n;
    }
  };
  orth(Q);
  const Z = new Float64Array(D * K);
  for (let it = 0; it < ITERATIONS; it++) {
    Z.fill(0);
    for (let i = 0; i < D; i++) {
      for (let j = 0; j < D; j++) {
        const g = G[i * D + j];
        if (!g) continue;
        for (let c = 0; c < K; c++) Z[i * K + c] += g * Q[j * K + c];
      }
    }
    Q = Float64Array.from(Z);
    orth(Q);
  }
  // Eigenvalues of G along Q are σ²; order the directions by them.
  const lam = new Float64Array(K);
  for (let c = 0; c < K; c++) {
    let v = 0;
    for (let i = 0; i < D; i++) { let gi = 0; for (let j = 0; j < D; j++) gi += G[i * D + j] * Q[j * K + c]; v += Q[i * K + c] * gi; }
    lam[c] = Math.max(v, 1e-12);
  }
  const order = [...lam.keys()].sort((a, b) => lam[b] - lam[a]);
  const u = new Float64Array(D * K);
  const sigma = new Float64Array(K);
  order.forEach((c, n) => { sigma[n] = Math.sqrt(lam[c]); for (let i = 0; i < D; i++) u[i * K + n] = Q[i * K + c]; });
  const docs = new Float64Array(D * K);
  for (let i = 0; i < D; i++) {
    let n = 0;
    for (let c = 0; c < K; c++) { const v = u[i * K + c] * sigma[c]; docs[i * K + c] = v; n += v * v; }
    n = Math.sqrt(n) || 1;
    for (let c = 0; c < K; c++) docs[i * K + c] /= n;
  }
  const buildMs = (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0;
  const space: SemanticSpace = { k: K, docs, u, sigma, rows, idf, buildMs };
  cache.set(corpus, space);
  return space;
}

/** Each section's cosine with the question in the meaning space (index = corpus.docs index). */
export function semanticScores(space: SemanticSpace, queryTokens: readonly string[]): Float64Array {
  const D = space.rows.length;
  const K = space.k;
  const q = new Map<string, number>();
  for (const t of queryTokens) { const w = space.idf.get(t); if (w) q.set(t, (q.get(t) || 0) + w); }
  const out = new Float64Array(D);
  if (!q.size) return out;
  // (A q) then fold in: x = (A q)ᵀ U Σ⁻¹ ... compared with U_i Σ (both scaled the same).
  const aq = new Float64Array(D);
  for (let i = 0; i < D; i++) aq[i] = dot(space.rows[i], q);
  const x = new Float64Array(K);
  let n = 0;
  for (let c = 0; c < K; c++) {
    let v = 0;
    for (let i = 0; i < D; i++) v += aq[i] * space.u[i * K + c];
    v /= space.sigma[c] || 1;
    x[c] = v;
    n += v * v;
  }
  n = Math.sqrt(n);
  if (!n) return out;
  for (let i = 0; i < D; i++) {
    let s = 0;
    for (let c = 0; c < K; c++) s += space.docs[i * K + c] * x[c];
    out[i] = s / n;
  }
  return out;
}
