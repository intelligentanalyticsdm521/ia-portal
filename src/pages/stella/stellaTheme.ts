// STELLA's palette and money formatter — a LEAF module, on purpose.
//
// Why this file exists (pre-walk pass 3b, 2026-09-09):
//
// These three lived in StellaShell.tsx. StellaShell imports
// RecordTransactionModal (the global "+ Record" button rides in the shell
// header); RecordTransactionModal imports SplitEditor; and both of those
// imported STELLA_RASPBERRY / STELLA_PETAL / fmtMoney back OUT of
// StellaShell. That is an import cycle whose members include `const`
// bindings, and a `const` in a cycle is in its temporal dead zone until its
// own module body has run.
//
// Whichever STELLA page the router reached first pulled the modules in the
// order that hits the dead zone, and EVERY STELLA page died with
// "Cannot access 'STELLA_LAVENDER' before initialization (the old name)" — Overview,
// Chart of Accounts, Bills, Reports, all of them. Function declarations in
// the same cycle survive it because they are hoisted, which is why nothing
// else in STELLA gave the game away.
//
// The cycle is broken here rather than at twenty-one call sites: a leaf
// module has nothing to be circular WITH. StellaShell still re-exports all
// three, so every existing `from "./StellaShell"` import keeps working.

// 10 Nov 2026 (Brandon LOCKED, IDA brand page): STELLA moved from Indigo #4C5BD4 /
// Lavender #E8E9FA to Raspberry. The same on both addresses (product colors are
// not IA's or IDA's). Twin of config/productTheme.ts PRODUCT_COLORS.stella and
// STELLA_ROSE / STELLA_PETAL there (a test checks they match); kept as literals so
// this module stays a leaf.
//   Raspberry #C2367F  STELLA's color: accents, buttons, the first chart series; white text on it passes (5.1 to 1)
//   Rose      #E0457B  fills only (gradients, highlights, the second chart series); never text, never white text on it
//   Petal     #FCE8F2  light backgrounds, borders and badges inside STELLA
//   Ink       #882659  STELLA's words on Petal or a tint (8.5 to 1 on white)
//   Tint      #FDF1F7  a selected row or card (was #EEF0FB); Wash #FFF8FB a quiet panel (was #FAFBFF)
export const STELLA_RASPBERRY = "#C2367F";
export const STELLA_ROSE = "#E0457B";
export const STELLA_PETAL = "#FCE8F2";
export const STELLA_INK = "#882659";
export const STELLA_TINT = "#FDF1F7";
export const STELLA_WASH = "#FFF8FB";

export function fmtMoney(n: number | string | null | undefined): string {
  const v = typeof n === "string" ? Number(n) : n ?? 0;
  const num = Number.isFinite(v as number) ? (v as number) : 0;
  return num.toLocaleString(undefined, { style: "currency", currency: "USD" });
}
