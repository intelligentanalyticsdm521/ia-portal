// useHasStella - does the active business have Ledger & Reporting (STELLA)?
//
// Move from QuickBooks (Brandon approved 18 Nov 2026, Q1): a business with STELLA moves on Ledger &
// Reporting > Ledger > Accounting > Move from QuickBooks; one with Invoicing & Administration and no
// STELLA moves on Import from another system (?move=quickbooks), customers, products and open
// invoices only. The OLIVER Dashboard line, the Import page's QuickBooks pointer and that page's
// move all ask this.
//
// The rail's own answer (lib/productAccess productLockedOnRail): the decided entitlement payload,
// else the sign-in list of products. true = has it, false = does not, null = nothing knows yet
// (the caller waits rather than guessing).
import { useLocation } from 'react-router-dom';
import { useProductAccess } from './useProductAccess';

export function hasStellaFrom(lockedOnRail: boolean | null): boolean | null {
  return lockedOnRail === null ? null : !lockedOnRail;
}

export function useHasStella(): boolean | null {
  const { pathname } = useLocation();
  const { isLockedOnRail, ready } = useProductAccess(pathname);
  const answer = hasStellaFrom(isLockedOnRail('stella'));
  // Still nothing known once the entitlement read is done: the Invoicing-only move, which writes
  // nothing to the books, is the safe one to offer (never a page that waits forever).
  if (answer === null && ready) return false;
  return answer;
}

export default useHasStella;
