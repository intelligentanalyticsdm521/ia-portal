/**
 * ForgeMemberPicker — choose a person in the organisation by NAME, for
 * "Assigned to" (Phase 3, D2). The value posted back is their id; nobody is
 * asked to know it. forge-api refuses an id that is not an active member, so
 * this list is a convenience, not the rule.
 */
import { memberLabel } from './forgeAccess';
import { useOrgMembers } from './useForge';

export function ForgeMemberPicker({ value, onChange, className }: {
  value: unknown;
  onChange: (v: string) => void;
  className?: string;
}) {
  const { members, error, loaded } = useOrgMembers();
  const current = String(value ?? '').toUpperCase();
  const known = members.some((m) => m.user_id.toUpperCase() === current);

  return (
    <>
      <select className={className} value={current} onChange={(e) => onChange(e.target.value)}>
        <option value="">Unassigned</option>
        {/* Kept visible rather than silently blanked: a <select> whose value is
            not an option shows nothing, and the next save would unassign. */}
        {loaded && current && !known && (
          <option value={current}>Someone no longer in your organisation</option>
        )}
        {members.map((m) => (
          <option key={m.user_id} value={m.user_id.toUpperCase()}>{memberLabel(m)}</option>
        ))}
      </select>
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </>
  );
}

export default ForgeMemberPicker;
