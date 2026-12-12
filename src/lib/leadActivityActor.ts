// leadActivityActor: who did it, on the lead window's Notes and Activity rows.
//
// Audit attribution (memory convention_audit_attribution_format): a consultant acting on a
// client reads with the agency's name ("Intelligent Analytics: Brandon Sheriff"); your own
// people read as themselves. No em dash on screen (the Portal's D8 rule).
//
// N-LEAD-ACTIVITY-ACTOR-GUID (walk pre-flight, WALK_LEAD_SCORE_FIT on review/1117 :5173, 19 Nov
// 2026): each "IL corrected" row printed the raw user id (3771ffe9-...) and a system row with only
// an agency read "Intelligent Analytics —". LUMEN now sends actor_name (services/leadgen/
// leadJournal.js withActorNames); an id is never printed, and a missing person prints nothing.

const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^@\s]+@[^@\s]+$/;

/** "<agency>: <person>", the person alone, the agency alone, or "" when there is nobody to name. */
export function actorLabel(organization: string | null | undefined, who: string | null | undefined): string {
  const org = String(organization || "").trim();
  const person = String(who || "").trim();
  if (org && person) return `${org}: ${person}`;
  return person || org;
}

export interface ActivityActor {
  actor_user_id?: string | null;
  actor_organization?: string | null;
  actor_name?: string | null;
}

/** The label for one Activity row: the name LUMEN read, else an email id; never a raw id. */
export function activityActorLabel(row: ActivityActor): string {
  const id = String(row.actor_user_id || "").trim();
  const name = String(row.actor_name || "").trim() || (EMAIL_RE.test(id) && !GUID_RE.test(id) ? id : "");
  return actorLabel(row.actor_organization, name);
}
