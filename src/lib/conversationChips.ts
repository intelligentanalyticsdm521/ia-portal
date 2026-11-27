// conversationChips.ts - the kind chips on CRM & Marketing > Outreach > Conversations. The inbox counts
// endpoint returns UNREAD conversations per kind; the chip filters ALL of that kind. A bare "(0)" read as
// "none exist" while the list held two, so the number is only drawn when there is something unread, and
// it says so.
export function kindChipLabel(name: string, unread: number | null | undefined): string {
  return unread && unread > 0 ? `${name} (${unread} unread)` : name;
}
