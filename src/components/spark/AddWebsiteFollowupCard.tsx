/**
 * AddWebsiteFollowupCard - IDA Basic's follow-up on SPARK Contacts after a website added through Add a website
 * is live (mockup knowledge-base/walks/MOCKUP_ADD_A_WEBSITE_2026-11-11.html, step 6, approved 15 Nov 2026).
 * Rule based, no AI cost. The card and its words come from arion-api GET /arion/sites/add-website/followups
 * (routes/arion/addWebsite.js followupCard):
 *
 *   same company   Create tag "<name>" and a list for it | Tag new website sign-ups automatically | Not now
 *                  (the tag and the list are made through SPARK's own POST /tags and /lists; every sign-up
 *                  from that website then gets the tag and joins the list, arion-api formDelivery)
 *   its own business (the sister's website)
 *                  Copy contacts tagged "<tag>" to <name> (opens SPARK > Lists > From another business with
 *                  that business and tag ready: the logged, consent-safe copy of business groups phase 2;
 *                  nothing is copied until the person presses Copy there) | Start <name> empty | Not now
 * The tag offered for the copy is the other business's tag that shares a word with the website's name (the
 * one with the most people), else the copy opens with Any tag (arion/addWebsite/addWebsiteFlow.ts bestTag).
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../app/AppState';
import { useAccessToken } from '../../auth/useAccessToken';
import { emergencyActAsHeaders } from '../../lib/emergencyActAs';
import { getViewAsTenantId } from '../../lib/viewAsTenant';
import { useSparkApi } from '../../hooks/useSparkApi';
import { useOliverApi } from '../../hooks/useOliverApi';
import { addWebsiteApi, addWebsiteTransport, type FollowupCard } from '../../arion/addWebsite/addWebsiteApi';
import { bestTag, cardLabel } from '../../arion/addWebsite/addWebsiteFlow';
import { crossBusinessListRoute, type SparkSourcesAnswer } from '../../lib/businessGroup';
import { IDA_COLORS } from '../../config/brand';

const idOf = (r: unknown): number | null => {
  const o = r as { id?: unknown; data?: { id?: unknown } } | null;
  const v = Number(o?.id ?? o?.data?.id);
  return Number.isInteger(v) && v > 0 ? v : null;
};

export function AddWebsiteFollowupCard() {
  const { activeTenantId } = useAppState();
  const { getToken } = useAccessToken();
  const spark = useSparkApi();
  const oliver = useOliverApi();
  const navigate = useNavigate();
  const tenantId = (getViewAsTenantId() || activeTenantId || '').toLowerCase();
  const api = useMemo(() => addWebsiteApi(addWebsiteTransport({ getToken: async () => (await getToken()).accessToken, tenantId, extraHeaders: emergencyActAsHeaders })), [getToken, tenantId]);
  const [card, setCard] = useState<FollowupCard | null>(null);
  const [tag, setTag] = useState<{ id: number; name: string } | null>(null);
  const [fromName, setFromName] = useState('your other business');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tenantId) return;
    let live = true;
    api.followups().then((r) => { if (live) setCard(r.cards[0] || null); }).catch(() => { if (live) setCard(null); });
    return () => { live = false; };
  }, [api, tenantId]);

  // The sister's card: the other business's tags, to name the one to copy.
  const { get } = oliver;
  useEffect(() => {
    if (!card || card.kind !== 'sister' || !card.fromTenantId) return;
    let live = true;
    get<SparkSourcesAnswer>('/business-group/spark/sources').then((s) => {
      if (!live) return;
      const src = s.sources.find((x) => x.tenant_id.toLowerCase() === String(card.fromTenantId).toLowerCase());
      if (!src) return;
      setFromName(src.name);
      setTag(bestTag(src.tags, [card.name]));
    }).catch(() => { /* the copy opens with Any tag */ });
    return () => { live = false; };
  }, [card, get]);

  if (!card || done === 'hidden') return null;

  async function act(id: FollowupCard['actions'][number]['id']) {
    if (!card) return;
    setBusy(true); setError(null);
    try {
      if (id === 'tag_and_list') {
        // The tag once: made only when SPARK does not have it yet.
        const have = await spark.get<unknown>('/tags').catch(() => null);
        const rows = (Array.isArray(have) ? have : (have as { data?: unknown[] } | null)?.data || []) as { name?: string }[];
        if (!rows.some((r) => String(r?.name || '').toLowerCase() === card.name.toLowerCase())) await spark.post('/tags', { name: card.name });
        const list = await spark.post('/lists', { name: card.name, description: `Sign-ups from the ${card.name} website (IDA Basic, Add a website).` });
        const listId = idOf(list);
        if (!listId) throw new Error('The list was not made. Try again.');
        await api.answer(card.siteId, 'tag_and_list', listId);
        setDone(`Done: new sign-ups from the ${card.name} website get the tag "${card.name}" and join the list "${card.name}".`);
      } else if (id === 'auto_tag') {
        await api.answer(card.siteId, 'auto_tag');
        setDone(`Done: new sign-ups from the ${card.name} website get the tag "${card.name}".`);
      } else if (id === 'copy') {
        await api.answer(card.siteId, 'copy');
        navigate(crossBusinessListRoute(card.fromTenantId || '', tag?.id || null));
        return;
      } else if (id === 'empty') {
        await api.answer(card.siteId, 'empty');
        setDone(`${card.name} starts with its own contacts only.`);
      } else {
        await api.answer(card.siteId, 'not_now');
        setDone('hidden');
      }
    } catch (e) {
      setError((e as Error).message || "That didn't work just now. Try again in a minute.");
    } finally { setBusy(false); }
  }

  return (
    <div className="mb-3 flex flex-col gap-2.5 rounded-xl border p-3.5" style={{ borderColor: IDA_COLORS.ultraviolet, background: '#F1E8FF' }} data-tour="spark-contacts-ida-add-website" data-testid="add-website-followup">
      <b className="text-xs" style={{ color: IDA_COLORS.ultraviolet }}>IDA</b>
      {done ? <p className="text-sm text-slate-900" role="status">{done}</p> : (
        <>
          <p className="text-sm text-slate-900">{card.sentence}</p>
          <div className="flex flex-wrap gap-2">
            {card.actions.map((x, i) => (
              <button key={x.id} type="button" disabled={busy} onClick={() => void act(x.id)} data-action={x.id}
                className={i === 0 ? 'rounded-lg px-3 py-1.5 text-sm font-bold text-white disabled:opacity-60' : 'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-60'}
                style={i === 0 ? { background: '#E8692A' } : undefined}>
                {cardLabel(x.label, tag?.name || null, fromName)}
              </button>
            ))}
          </div>
        </>
      )}
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
    </div>
  );
}

export default AddWebsiteFollowupCard;
