/**
 * GroupContactOverlap — "Also a <business> customer" on a SPARK contact (business groups, phase 2;
 * mockup walks/MOCKUP_BUSINESS_GROUP_2026-11-11.html APPROVED 11 Nov 2026, tab 3):
 *
 *   Jordan Ellis
 *   [Also a Briarwood Dental patient]
 *   [In Briarwood Sleep           ]  [Seen from Briarwood Dental                              ]
 *   [Lists: ... Email: subscribed. ]  [Patient since 2019. Only the fact of being a patient     ]
 *   [Texts: not asked yet.         ]  [shows here; Dental notes, money and consent stay in ...]
 *
 * The same person (same email, or same phone however it is written) in another business of the group
 * the signed-in person owns or runs. ONLY that fact and the year: the API (oliver-api
 * GET /business-group/spark/overlap/:id) reads nothing else of the other business. Shown only when the
 * person runs this business in a group view (useBusinessGroupSummary); otherwise no request is made.
 */
import { useEffect, useState } from 'react';
import { useOliverApi } from '../../hooks/useOliverApi';
import { useBusinessGroupSummary } from '../../hooks/useBusinessGroupSummary';
import { IDA_COLORS } from '../../config/brand';
import { alsoCustomerWords, emailWords, seenFromWords, textWords, type OverlapAnswer } from '../../lib/businessGroup';

/** The sister businesses this contact is also a customer of ([] while loading, or with no group view). */
export function useContactOverlap(contactId: number | null): OverlapAnswer['also'] {
  const { get } = useOliverApi();
  const { inGroupView } = useBusinessGroupSummary();
  const [also, setAlso] = useState<OverlapAnswer['also']>([]);
  useEffect(() => {
    setAlso([]);
    if (!inGroupView || !contactId) return;
    let live = true;
    get<OverlapAnswer>(`/business-group/spark/overlap/${contactId}`)
      .then((r) => { if (live) setAlso(r?.also || []); })
      .catch(() => { if (live) setAlso([]); });
    return () => { live = false; };
  }, [get, inGroupView, contactId]);
  return also;
}

/** The chip(s) under the contact's name. */
export function AlsoCustomerChips({ also }: { also: OverlapAnswer['also'] }) {
  if (!also.length) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1" data-group-overlap>
      {also.map((a) => (
        <span
          key={a.tenant_id}
          className="inline-block rounded-full border bg-white px-2 py-px text-[11px] font-bold"
          style={{ color: IDA_COLORS.ultraviolet, borderColor: IDA_COLORS.ultraviolet }}
        >
          {alsoCustomerWords(a.name)}
        </span>
      ))}
    </span>
  );
}

interface HereContact {
  email?: string | null;
  email_unsubscribed?: boolean | null;
  marketing_optin?: boolean | null;
  phone?: string | null;
  mobile_phone?: string | null;
  sms_unsubscribed?: boolean | null;
  sms_opt_out?: boolean | null;
  sms_consent?: boolean | null;
}

/** The two cards at the top of the contact's Overview: this business, and what shows from the other. */
export function GroupOverlapCards({ also, hereName, contact, listNames }: {
  also: OverlapAnswer['also'];
  hereName: string | null;
  contact: HereContact;
  listNames: string[] | null;
}) {
  if (!also.length) return null;
  return (
    <div className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]" data-tour="contact-group-overlap">
      <div className="rounded-lg border border-slate-200 bg-white p-3">
        <h3 className="text-sm font-bold text-slate-900">In {hereName || 'this business'}</h3>
        <p className="mt-1 text-xs text-slate-600">
          Lists: {listNames === null ? '...' : listNames.length ? listNames.join(', ') : 'none'}.
          {' '}Email: {emailWords(contact)}. Texts: {textWords(contact)}.
        </p>
      </div>
      {also.map((a) => (
        <div key={a.tenant_id} className="rounded-lg border border-slate-200 bg-white p-3" data-seen-from={a.tenant_id}>
          <h3 className="text-sm font-bold text-slate-900">Seen from {a.name}</h3>
          <p className="mt-1 text-xs text-slate-600">{seenFromWords(a)}</p>
        </div>
      ))}
    </div>
  );
}
