/**
 * Money on the Job Board. PURE.
 * D-JOB-BOARD-MONEY-ONE-DECIMAL (readiness audit, 22 Nov 2026): a $325.50 job
 * read "$325.5" on its card (maximumFractionDigits 2 with no minimum). Whole
 * dollars stay short ("$580"); any cents show both digits ("$325.50").
 */
export function fmtBoardMoney(n?: number | null): string {
  const v = Number(n ?? 0);
  const safe = Number.isFinite(v) ? v : 0;
  const cents = Math.round(Math.abs(safe) * 100) % 100 !== 0;
  return `$${safe.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: 2 })}`;
}
