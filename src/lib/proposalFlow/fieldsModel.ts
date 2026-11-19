/**
 * lib/proposalFlow/fieldsModel.ts — Settings > Your business > Proposal fields
 * (proposal flow, approved 17 Nov 2026). Pure rules for the card.
 */

export interface ProposalField {
  field_key: string;
  label: string;
  help: string;
  value: string;
  builtin?: boolean;
  used_by?: string[];
}

/** The fields whose value differs from what is stored, as the save sends them. A cleared value is a real change. */
export function changedFields(fields: ProposalField[], values: Record<string, string>): Array<{ field_key: string; label: string; help: string; value: string }> {
  return fields
    .filter((f) => String(values[f.field_key] ?? "").trim() !== String(f.value ?? "").trim())
    .map((f) => ({ field_key: f.field_key, label: f.label, help: f.help, value: String(values[f.field_key] ?? "").trim() }));
}

/** "RII Snow Removal (standard)", "2 templates", or a dash when no template uses it yet. */
export function usedByWords(usedBy: string[] | undefined | null): string {
  const list = Array.isArray(usedBy) ? usedBy : [];
  if (!list.length) return "-";
  return list.length === 1 ? list[0] : `${list.length} templates`;
}

/** Why a new field cannot be added yet, or "" when it can. */
export function newFieldRefusal(label: string, existing: ProposalField[]): string {
  const name = String(label ?? "").trim();
  if (!name) return "Give the field a name first.";
  if (!/[a-z0-9]/i.test(name)) return "The name needs a letter or a number in it.";
  if (existing.some((f) => f.label.trim().toLowerCase() === name.toLowerCase())) return `You already have a field called ${name}.`;
  return "";
}

export default { changedFields, usedByWords, newFieldRefusal };
