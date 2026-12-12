// Progressive US phone formatter — formats as the user types so a mistyped
// number is easy to spot. Produces e.g. "+1 (555) 555-5555".
//
// F-03 fix (2026-05-26): only emit CLOSING formatting characters when the
// next digit group has at least one character. Prior behavior auto-added
// `) ` after the 3rd digit, which trapped backspace inside `(555)` — the
// formatter kept re-adding the same `) ` the user just deleted, looping
// the cursor at the parens forever. With this change, "(555" is the rest
// state when the user has typed exactly 3 digits; typing the 4th promotes
// the display to "(555) 5"; backspacing from there drops the visible char
// and the user escapes the parens normally.
export function formatPhone(raw: string): string {
  let d = (raw || "").replace(/\D/g, "").slice(0, 11);
  let cc = "";
  if (d.length === 11) { cc = d[0]; d = d.slice(1); }
  else if (d.length === 10) { cc = "1"; }
  // A stored 7-digit local number (no area code) reads "555-0142", not "(555) 014-2".
  if (d.length === 7 && !cc) return `${d.slice(0, 3)}-${d.slice(3)}`;
  const a = d.slice(0, 3);
  const b = d.slice(3, 6);
  const c = d.slice(6, 10);
  let out = "";
  if (cc) out += `+${cc} `;
  if (a) out += `(${a}`;
  // Only close the area-code parens once there's a digit in the next group.
  // This stops the "backspace gets eaten" loop reported in F-03.
  if (a.length === 3 && b) out += ") ";
  if (b) out += b;
  // Same principle for the dash — only render once a digit follows it.
  if (b.length === 3 && c) out += "-";
  if (c) out += c;
  return out;
}

/**
 * A phone number as an owner reads it on a profile or list (8 Dec 2026, Codex: 555-0142 showed as
 * "(555) 014-2"). Only a real 10-digit number (or 11 with a leading 1) is shaped as "(555) 555-5555";
 * a 7-digit local number reads "555-0142"; anything else (an extension, a "+44 ..." number, a
 * half-typed one) is shown exactly as it was typed. It never cuts a number into a wrong shape.
 */
export function displayPhone(raw: string | null | undefined): string {
  const s = (raw ?? "").trim();
  if (!s) return "";
  if (s.startsWith("+")) return s;
  const d = s.replace(/\D/g, "");
  if (/[a-z]/i.test(s)) return s; // "ext", words: as typed
  if (d.length === 10 || (d.length === 11 && d[0] === "1")) {
    const n = d.slice(-10);
    return `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`;
  }
  if (d.length === 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return s;
}
