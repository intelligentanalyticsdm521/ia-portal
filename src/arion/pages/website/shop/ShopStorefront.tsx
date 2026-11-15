import React from 'react';
import { Link } from 'react-router-dom';
import { Card, ErrorBanner, WarnNotice } from '../../../components/Ui';
import { useOliverApi } from '../../../../hooks/useOliverApi';
import { shopApi, dollars, centsToField, fieldToCents, type DiscountCode, type ShopStatus } from '../../../../lib/shopApi';

/**
 * Website > Shop > Storefront design — how the shop looks on the website and
 * how it sells: open or closed, shipping (flat rate, free over $X), sales tax
 * (Stripe Tax on the business's own Stripe account), donations (one-time and
 * monthly, "donor pays the fees" ticked by default), discount codes, and the
 * Shop widgets in the Design Builder (Shop page, category page, product page,
 * cart button, donate).
 *
 * Never OUR share here (Brandon, 22 Oct 2026): the server's fees_line is the
 * total per sale at each ARION plan ("Pro: 2.9% + 45¢ per sale · Business:
 * 2.9% + 30¢ per sale") with "See full fee terms", which opens /fees, the only
 * page that splits it. The Donations card shows the server's gift_fees_line
 * ("Gifts, every plan: 2.9% + 35¢ per gift"): one fee on every plan since
 * 13 Nov 2026 (Brandon).
 */
const input: React.CSSProperties = { font: 'inherit', fontSize: 14, padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: 8, width: '100%', boxSizing: 'border-box', minHeight: 40 };
const label: React.CSSProperties = { display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 };
const row: React.CSSProperties = { display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 };

function errorWords(e: unknown): string {
  const err = e as { body?: { message?: string } } | null;
  return err?.body?.message || 'That could not be saved just now. Try again in a minute.';
}

export function ShopStorefront({ status, onSaved }: { status: ShopStatus; onSaved: () => Promise<void> }) {
  const api = useOliverApi();
  const s = status.settings;
  const [f, setF] = React.useState(() => ({
    is_open: s.is_open,
    site_origins: (s.site_origins_list || []).join('\n'),
    ship_flat: centsToField(s.ship_flat_cents),
    ship_free_over: centsToField(s.ship_free_over_cents),
    ship_countries: s.ship_countries || 'US',
    collect_tax: s.collect_tax,
    donations_enabled: s.donations_enabled,
    donation_org_name: s.donation_org_name || status.business_name || '',
    donation_amounts: (s.donation_amounts || []).map((c) => String(c / 100)).join(', '),
    donation_monthly: s.donation_monthly,
    donation_cover_default: s.donation_cover_default,
  }));
  const [saving, setSaving] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const set = (patch: Partial<typeof f>) => { setF({ ...f, ...patch }); setMsg(null); };

  const save = async () => {
    const flat = fieldToCents(f.ship_flat);
    const free = fieldToCents(f.ship_free_over);
    if (Number.isNaN(flat) || Number.isNaN(free)) { setMsg({ ok: false, text: 'Shipping amounts are dollars and cents, like 7.99.' }); return; }
    const amounts = f.donation_amounts.split(/[\s,]+/).filter(Boolean).map((x) => fieldToCents(x));
    if (f.donations_enabled && (!amounts.length || amounts.some((c) => c == null || Number.isNaN(c) || c < 100))) {
      setMsg({ ok: false, text: 'Suggested gifts are dollar amounts of at least $1, like 25, 50, 100.' }); return;
    }
    setSaving(true); setMsg(null);
    try {
      await shopApi.saveSettings(api, {
        is_open: f.is_open, site_origins: f.site_origins, ship_flat_cents: flat, ship_free_over_cents: free,
        ship_countries: f.ship_countries, collect_tax: f.collect_tax, donations_enabled: f.donations_enabled,
        donation_org_name: f.donation_org_name, ...(amounts.length ? { donation_amounts: amounts } : {}),
        donation_monthly: f.donation_monthly, donation_cover_default: f.donation_cover_default,
      });
      await onSaved();
      setMsg({ ok: true, text: 'Saved.' });
    } catch (e) {
      setMsg({ ok: false, text: errorWords(e) });
    } finally {
      setSaving(false);
    }
  };

  const charityWarning = status.hestia.has && status.hestia.readable && !status.hestia.is_nonprofit_rate_approved ? status.hestia.warning : null;

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <Card title="Selling">
        <div style={{ display: 'grid', gap: 14 }}>
          <label style={row}><input type="checkbox" data-tour="shop-open" checked={f.is_open} onChange={(e) => set({ is_open: e.target.checked })} />Your shop is open (products in the shop can be bought on your website)</label>
          <label style={label}>Your website addresses (one a line). After paying, buyers come back to the page they were on; on any other address they see a plain thank-you page.
            <textarea style={{ ...input, minHeight: 64 }} value={f.site_origins} onChange={(e) => set({ site_origins: e.target.value })} placeholder="https://www.yourbusiness.com" />
          </label>
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
            <label style={label}>Shipping, flat rate ($)<input style={input} inputMode="decimal" value={f.ship_flat} onChange={(e) => set({ ship_flat: e.target.value })} placeholder="0.00" /></label>
            <label style={label}>Free shipping over ($)<input style={input} inputMode="decimal" value={f.ship_free_over} onChange={(e) => set({ ship_free_over: e.target.value })} placeholder="Leave empty for never" /></label>
            <label style={label}>Ship to (country codes)<input style={input} value={f.ship_countries} onChange={(e) => set({ ship_countries: e.target.value })} placeholder="US" /></label>
          </div>
          <label style={row}><input type="checkbox" checked={f.collect_tax} onChange={(e) => set({ collect_tax: e.target.checked })} />Add sales tax at checkout (Stripe Tax works it out on your own Stripe account; turn on Stripe Tax there first)</label>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            Buyers pay on Stripe's secure checkout page: cards, Apple Pay and Google Pay. {status.fees_line}. <Link to={status.fees_href} target="_blank" rel="noopener">{status.fees_link_label}</Link>
          </div>
        </div>
      </Card>

      <Card title="Donations">
        <div style={{ display: 'grid', gap: 14 }}>
          <label style={row}><input type="checkbox" data-tour="shop-donations-on" checked={f.donations_enabled} onChange={(e) => set({ donations_enabled: e.target.checked })} />Take gifts on your website (one-time{f.donation_monthly ? ' and monthly' : ''})</label>
          {f.donations_enabled && (
            <>
              <label style={label}>The name donors see ("100% goes to …")<input style={input} value={f.donation_org_name} onChange={(e) => set({ donation_org_name: e.target.value })} /></label>
              <label style={label}>Suggested gifts ($, separated by commas)<input style={input} value={f.donation_amounts} onChange={(e) => set({ donation_amounts: e.target.value })} placeholder="25, 50, 100, 250" /></label>
              <label style={row}><input type="checkbox" checked={f.donation_monthly} onChange={(e) => set({ donation_monthly: e.target.checked })} />Offer monthly giving</label>
              <label style={row}><input type="checkbox" checked={f.donation_cover_default} onChange={(e) => set({ donation_cover_default: e.target.checked })} />Tick "Add a little so 100% goes to {f.donation_org_name || 'you'}" for the donor (they can untick it)</label>
              {status.gift_fees_line && (
                <div data-gift-fees-line style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                  {status.gift_fees_line}. <Link to={status.fees_href} target="_blank" rel="noopener">{status.fees_link_label}</Link>
                </div>
              )}
              {status.hestia.has && <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Gifts land in HESTIA too, with the donor on file, as well as in OLIVER.</div>}
              {charityWarning && (
                <WarnNotice>
                  <span data-testid="shop-charity-warning">{charityWarning}</span>{' '}
                  <Link to="/app/services/forge/hestia/setup">Charity rate in HESTIA setup</Link>
                </WarnNotice>
              )}
            </>
          )}
        </div>
      </Card>

      {msg && (msg.ok ? <div role="status" style={{ color: '#065F46', fontWeight: 600 }}>{msg.text}</div> : <ErrorBanner message={msg.text} />)}
      <div><button type="button" className="abtn abtn-sky" data-tour="shop-save-settings" style={{ minHeight: 44 }} disabled={saving} onClick={() => void save()}>{saving ? 'Saving…' : 'Save'}</button></div>

      <DiscountCodes connected={status.payments.connected} />

      <Card title="Put the shop on your website">
        <div style={{ display: 'grid', gap: 10, fontSize: 14 }}>
          <p style={{ margin: 0 }}>In Website Studio, the <strong>Shop</strong> group adds: <strong>Shop</strong> (your shop page; name a category for a category page), <strong>Product</strong> (one product page for every product), <strong>Cart button</strong> (for the header) and <strong>Donate</strong>. They are already connected to this shop and take your theme's colors and fonts.</p>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)' }}>Your shop: <code data-testid="shop-key">{s.shop_key || 'made when you first save'}</code></p>
          <div><Link className="abtn abtn-sky" to="/app/services/arion_website_pages?studio=page&id=" data-tour="shop-open-builder" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 40 }}>Open Website Studio</Link></div>
        </div>
      </Card>
    </div>
  );
}

function DiscountCodes({ connected }: { connected: boolean }) {
  const api = useOliverApi();
  const [list, setList] = React.useState<DiscountCode[] | null>(null);
  const [note, setNote] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [code, setCode] = React.useState('');
  const [kind, setKind] = React.useState<'percent' | 'amount'>('percent');
  const [value, setValue] = React.useState('');
  const [uses, setUses] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const r = await shopApi.codes(api);
      setList(Array.isArray(r) ? r : []);
    } catch (e) { setError(errorWords(e)); setList([]); }
  }, [api]);
  React.useEffect(() => { if (api.ready && connected) void load(); }, [api.ready, connected, load]);

  const add = async () => {
    setBusy(true); setError(null); setNote(null);
    try {
      await shopApi.addCode(api, { code, ...(kind === 'percent' ? { percent_off: Number(value) } : { amount_off: value }), ...(uses ? { max_redemptions: Number(uses) } : {}) });
      setCode(''); setValue(''); setUses('');
      setNote('Added. Buyers type it on the checkout page.');
      await load();
    } catch (e) { setError(errorWords(e)); } finally { setBusy(false); }
  };

  return (
    <Card title="Discount codes">
      {!connected ? (
        <p style={{ margin: 0, fontSize: 14 }}>Connect a Stripe account first: discount codes live on your own Stripe account.</p>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {list && list.length > 0 && (
            <table className="data-table" style={{ width: '100%', fontSize: 13 }}>
              <thead><tr><th style={{ textAlign: 'left' }}>Code</th><th style={{ textAlign: 'left' }}>Off</th><th style={{ textAlign: 'left' }}>Used</th><th style={{ textAlign: 'left' }}>State</th><th /></tr></thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id}>
                    <td><code>{c.code}</code></td>
                    <td>{c.percent_off != null ? `${c.percent_off}%` : dollars(c.amount_off_cents)}</td>
                    <td>{c.times_redeemed}{c.max_redemptions ? ` of ${c.max_redemptions}` : ''}</td>
                    <td>{c.active ? 'On' : 'Off'}</td>
                    <td style={{ textAlign: 'right' }}>{c.active && <button type="button" className="abtn shop-ghost" style={{ fontSize: 12, minHeight: 32 }} disabled={busy} onClick={() => void (async () => { setBusy(true); try { await shopApi.stopCode(api, c.id); await load(); } catch (e) { setError(errorWords(e)); } finally { setBusy(false); } })()}>Turn off</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {list && list.length === 0 && <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>No codes yet.</div>}
          <div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', alignItems: 'end' }}>
            <label style={label}>Code<input style={input} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SPRING10" /></label>
            <label style={label}>Off
              <select style={input} value={kind} onChange={(e) => setKind(e.target.value as 'percent' | 'amount')}><option value="percent">Percent</option><option value="amount">Dollars</option></select>
            </label>
            <label style={label}>{kind === 'percent' ? 'Percent' : 'Dollars'}<input style={input} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder={kind === 'percent' ? '10' : '5.00'} /></label>
            <label style={label}>Uses (optional)<input style={input} inputMode="numeric" value={uses} onChange={(e) => setUses(e.target.value)} /></label>
            <button type="button" className="abtn abtn-sky" data-tour="shop-add-code" style={{ minHeight: 40 }} disabled={busy || !code || !value} onClick={() => void add()}>Add code</button>
          </div>
          {note && <div role="status" style={{ color: '#065F46', fontSize: 13 }}>{note}</div>}
          {error && <ErrorBanner message={error} />}
        </div>
      )}
    </Card>
  );
}
