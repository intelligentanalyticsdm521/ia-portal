/**
 * auth/useSignIns.ts - the account menu's sign-ins (approved mockup MOCKUP_MULTI_SIGNIN_2026-12-08, screen 1).
 * The active sign-in's email, every other sign-in this browser knows (with the business it last opened), and
 * the actions: Switch (setActiveAccount, then Home as that sign-in), Add another sign-in (Microsoft's sign-in),
 * Sign out of all. Remembers the open business's name for the active sign-in, so another sign-in's menu can
 * name it. Under VITE_DEV_AUTH=1 there is no MSAL session: no other sign-ins.
 */
import { useCallback, useEffect, useMemo } from 'react';
import { useMsal } from '@azure/msal-react';
import { useAccessToken } from './useAccessToken';
import { addSignIn, switchSignIn } from './pca';
import { otherSignIns, pickActiveAccount, readUses, withBusiness, writeUses } from './signIns';
import { accountEmail } from '../arion/build/signInLink';
import { DEV_AUTH } from '../lib/devAuth';
import type { AccountMenuSignIns } from '../components/AccountMenu';

export function useSignIns(businessName?: string | null): AccountMenuSignIns {
  const { instance, accounts } = useMsal();
  const { logoutAll } = useAccessToken();
  const active = DEV_AUTH ? undefined : pickActiveAccount(instance, accounts);
  const activeId = active?.homeAccountId ?? null;
  const accountsKey = accounts.map((a) => a.homeAccountId).join('|');

  useEffect(() => {
    if (!activeId || !businessName) return;
    writeUses(withBusiness(readUses(), activeId, businessName, Date.now()));
  }, [activeId, businessName]);

  const others = useMemo(
    () => (DEV_AUTH ? [] : otherSignIns(accounts.map((a) => ({ id: a.homeAccountId, email: accountEmail(a) })), activeId, readUses())),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accountsKey, activeId],
  );

  const onSwitch = useCallback((id: string) => {
    const account = instance.getAllAccounts().find((a) => a.homeAccountId === id);
    if (account) switchSignIn(instance, account);
  }, [instance]);
  const onAdd = useCallback(() => { void addSignIn(instance); }, [instance]);
  const onSignOutAll = useCallback(() => { void logoutAll(); }, [logoutAll]);

  return { email: accountEmail(active), others, onSwitch, onAdd, onSignOutAll };
}
