// PlaceholderPill: the "Placeholder" tag beside a name in SPARK > Contacts and OLIVER >
// Customers (shared Add contact drawer, scope SCOPE_ADD_CONTACT_SHARED_2026-11-17 section 3.4:
// "Tagged Placeholder in both lists"). A placeholder is a record saved before its real
// details are known ("Customer 1", or a business whose main contact is not known yet).
// Filling the record clears it. The mockup's amber pill.

export function PlaceholderPill({ on }: { on: boolean | number | null | undefined }) {
  if (!on) return null;
  return (
    <span
      data-testid="placeholder-pill"
      title="Saved before the real details were known. Fill in the record to clear this."
      style={{
        display: "inline-block", borderRadius: 999, padding: "1px 9px", fontSize: 11.5, fontWeight: 700,
        whiteSpace: "nowrap", background: "#FEF3C7", color: "#92400E",
      }}
    >
      Placeholder
    </span>
  );
}

export default PlaceholderPill;
