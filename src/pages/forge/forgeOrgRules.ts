/**
 * forgeOrgRules.ts — the two organization settings with a shape, checked as
 * the person types. Pure. The same rules as forge-api's
 * lib/orgSettingsRules.js, which refuses the save if these are skipped, and
 * the database's own constraints behind that (009).
 */

export interface RuleResult { ok: boolean; value?: string | null; message?: string }

/** NN-NNNNNNN, from nine digits typed with or without the hyphen. Blank = not entered yet. */
export function checkEin(raw: string | null | undefined): RuleResult {
  const typed = String(raw ?? '').trim();
  if (!typed) return { ok: true, value: null };
  const digits = typed.replace(/[\s-]/g, '');
  if (!/^\d{9}$/.test(digits)) {
    return { ok: false, message: 'An EIN is nine digits, written like 12-3456789. Check the number on your IRS letter, then save again.' };
  }
  return { ok: true, value: `${digits.slice(0, 2)}-${digits.slice(2)}` };
}

/** 1-12 letters or numbers. Never blank: every receipt number starts with it. */
export function checkReceiptPrefix(raw: string | null | undefined): RuleResult {
  const typed = String(raw ?? '').trim();
  if (!typed) return { ok: false, message: "Receipt numbers need a prefix. Put back R, or use your organization's initials, then save again." };
  if (typed.length > 12) return { ok: false, message: 'Keep the receipt prefix to 12 letters or numbers, then save again.' };
  if (!/^[A-Za-z0-9]+$/.test(typed)) {
    return { ok: false, message: 'Use only letters and numbers in the receipt prefix (for example HHF), then save again.' };
  }
  return { ok: true, value: typed };
}
