// lib/frontDeskSetup.ts - Settings > OLIVER > Your apps > Front Desk setup (OLIVER app versions PHASE 2,
// approved by Brandon 19 Nov 2026; mockup walks/MOCKUP_OLIVER_APP_VERSIONS_2026-11-19.html screens 2c
// and 5). The shapes oliver-api GET /front-desk/setup answers (routes/frontDesk.js) and the pure rules
// the panel shows.
//
// What the owner sets here for the shared counter tablet: the rooms and equipment that can be booked
// (with clean-up minutes), each team member's staff PIN (money on the tablet needs one), the lobby
// intake form, and the tablets themselves (a 6-digit code to pair one, Remove to stop one at once).
// The mockup shows what these make on the tablet; this panel's own layout is built without a mockup
// (the smallest list-and-button pattern of the Your apps page).

export interface FdResource { resource_id: string; kind: "room" | "equipment"; name: string; cleanup_minutes: number; is_active: boolean }
export interface FdStaff { worker_id: string; name: string; has_pin: boolean; pin_set_at: string | null }
export interface FdQuestion { key: string; label: string; kind: "text" | "choice"; options: string[] }
export interface FdForm { on: boolean; title: string; questions: FdQuestion[] }
export interface FdTablet {
  device_id: string; name: string; state: "paired" | "waiting"; paired_at: string | null; last_seen_at: string | null;
  pair_code_expires_at: string | null; created_by_name: string | null;
}
export interface FdSetup {
  crew_template: string;
  resources: FdResource[];
  staff: FdStaff[];
  form: FdForm;
  form_updated_by: string | null;
  tablets: FdTablet[];
  notice?: string;
  code?: string;
  code_expires_at?: string;
  code_device_id?: string;
}

export const FD_WORDS = Object.freeze({
  title: "Front Desk setup",
  help: "Your counter tablet: what can be booked, who can take money, the lobby form, and the tablets themselves.",
  rooms: "Rooms and equipment",
  roomsHelp: "Booked together with the person. A room's clean-up minutes keep it busy after each booking.",
  pins: "Staff PINs",
  pinsHelp: "Anyone can check guests in. Money (checkout) needs a staff PIN, and the checkout is saved under that person. 4 to 6 digits; each person's is their own.",
  form: "Lobby intake form",
  formHelp: "Guests fill it in and sign on the counter tablet. The board warns about anyone who has not signed.",
  tablets: "Front desk tablets",
  tabletsHelp: "On the tablet, open your crew app address and go to /desk, then type the code. After that the tablet needs no sign-in.",
  addTablet: "Add a tablet",
  notFrontDesk: "Pick Front Desk above to set up your counter tablet.",
});

/** "Suite B · 15 min clean-up" / "Hot stone set". PURE. */
export function resourceLine(r: Pick<FdResource, "kind" | "name" | "cleanup_minutes">): string {
  return r.kind === "room" && r.cleanup_minutes > 0 ? `${r.name} · ${r.cleanup_minutes} min clean-up` : r.name;
}

/** "6 of 8 team members have a PIN". PURE. */
export function pinCountLine(staff: FdStaff[]): string {
  const n = staff.filter((s) => s.has_pin).length;
  return `${n} of ${staff.length} team member${staff.length === 1 ? "" : "s"} ${n === 1 ? "has" : "have"} a PIN`;
}

/** The PIN box: digits only, 4 to 6. PURE (the API checks again). */
export const pinLooksRight = (v: string): boolean => /^\d{4,6}$/.test(v.trim()) && !/^(\d)\1+$/.test(v.trim());

/** The next free question key: q1, q2 ... PURE. */
export function nextQuestionKey(qs: FdQuestion[]): string {
  const used = new Set(qs.map((q) => q.key));
  for (let i = 1; i < 100; i += 1) if (!used.has(`q${i}`)) return `q${i}`;
  return `q${Date.now() % 100000}`;
}

/** "Choices: Light, Medium, Firm" typed as one line -> the options. PURE. */
export const optionsFromText = (s: string): string[] => s.split(",").map((x) => x.trim()).filter(Boolean);

/** "Paired · last seen 10:05" / "Waiting for the code until 10:20". PURE. */
export function tabletLine(t: FdTablet, fmt: (iso: string) => string): string {
  if (t.state === "waiting") return t.pair_code_expires_at ? `Waiting for the code until ${fmt(t.pair_code_expires_at)}` : "Waiting for the code";
  return t.last_seen_at ? `Paired · last seen ${fmt(t.last_seen_at)}` : "Paired";
}

/** The code box goes once its tablet is paired, removed, or the code ran out. PURE. */
export function codeIsDone(tablet: Pick<FdTablet, "state"> | undefined, until: string, now: Date = new Date()): boolean {
  if (!tablet) return true;
  if (tablet.state === "paired") return true;
  return new Date(until).getTime() <= now.getTime();
}
