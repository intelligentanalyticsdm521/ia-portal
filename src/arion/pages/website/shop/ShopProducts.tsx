import React from 'react';
import { Card, DetailsModal, EmptyPanel, ErrorBanner, Loading } from '../../../components/Ui';
import { useOliverApi } from '../../../../hooks/useOliverApi';
import { shopApi, dollars, centsToField, fieldToCents, type ShopProduct } from '../../../../lib/shopApi';

/**
 * Website > Shop > Products — OLIVER's catalog, the products part of it.
 * A product is an OLIVER catalog offering (Products & Services lists it too);
 * each variant (size, color …) is one of its prices, with its own stock.
 */
interface VariantRow { price_id?: string; options: Record<string, string>; price: string; track_stock: boolean; stock_qty: string; sku: string; removed?: boolean }
interface Draft { id?: string; name: string; description: string; kind: 'physical' | 'digital'; image_url: string; in_shop: boolean; option_names: string; variants: VariantRow[] }

const blankDraft = (): Draft => ({ name: '', description: '', kind: 'physical', image_url: '', in_shop: true, option_names: '', variants: [{ options: {}, price: '', track_stock: false, stock_qty: '', sku: '' }] });

function draftOf(p: ShopProduct): Draft {
  return {
    id: p.id, name: p.name, description: p.description, kind: p.kind, image_url: p.image_url || '', in_shop: p.in_shop,
    option_names: p.option_names.join(', '),
    variants: p.variants.map((v) => ({ price_id: v.price_id, options: { ...v.options }, price: centsToField(v.price_cents), track_stock: v.track_stock, stock_qty: v.stock_qty == null ? '' : String(v.stock_qty), sku: v.sku || '' })),
  };
}

const optionNamesOf = (d: Draft) => [...new Set(d.option_names.split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 3);

function errorWords(e: unknown): string {
  const err = e as { body?: { message?: string }; message?: string } | null;
  return err?.body?.message || 'That could not be saved just now. Try again in a minute.';
}

function priceRange(p: ShopProduct): string {
  if (!p.variants.length) return '—';
  const lo = Math.min(...p.variants.map((v) => v.price_cents));
  const hi = Math.max(...p.variants.map((v) => v.price_cents));
  return lo === hi ? dollars(lo) : `${dollars(lo)} – ${dollars(hi)}`;
}

function stockWords(p: ShopProduct): string {
  const tracked = p.variants.filter((v) => v.track_stock);
  if (!tracked.length) return 'Not counted';
  const total = tracked.reduce((a, v) => a + (v.stock_qty ?? 0), 0);
  return total === 0 ? 'Sold out' : `${total} left`;
}

const input: React.CSSProperties = { font: 'inherit', fontSize: 14, padding: '8px 10px', border: '1px solid #CBD5E1', borderRadius: 8, width: '100%', boxSizing: 'border-box', minHeight: 40 };
const label: React.CSSProperties = { display: 'grid', gap: 4, fontSize: 13, fontWeight: 600 };

export function ShopProducts() {
  const api = useOliverApi();
  const [list, setList] = React.useState<ShopProduct[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try { setList(await shopApi.products(api)); setError(null); } catch (e) { setError(errorWords(e)); }
  }, [api]);
  React.useEffect(() => { if (api.ready) void load(); }, [api.ready, load]);

  const save = async () => {
    if (!draft) return;
    const names = optionNamesOf(draft);
    if (!draft.name.trim()) { setFormError('Give the product a name.'); return; }
    const live = draft.variants.filter((v) => !v.removed);
    if (!live.length) { setFormError('A product needs at least one price.'); return; }
    for (const v of live) {
      const c = fieldToCents(v.price);
      if (c == null || Number.isNaN(c) || c < 50) { setFormError('Each price must be at least $0.50, like 12.50.'); return; }
      if (v.track_stock && !/^\d+$/.test(v.stock_qty.trim())) { setFormError('Stock is a whole number, 0 or more.'); return; }
      if (names.some((n) => !String(v.options[n] || '').trim())) { setFormError(`Each price needs a ${names.join(' and ')}.`); return; }
    }
    const variantBody = (v: VariantRow) => ({
      price: v.price, track_stock: v.track_stock, stock_qty: v.track_stock ? Number(v.stock_qty) : null, sku: v.sku,
      options: Object.fromEntries(names.map((n) => [n, String(v.options[n] || '').trim()])),
    });
    setSaving(true); setFormError(null);
    try {
      if (!draft.id) {
        await shopApi.addProduct(api, {
          name: draft.name, description: draft.description, kind: draft.kind, image_url: draft.image_url || null,
          in_shop: draft.in_shop, option_names: names, variants: live.map(variantBody),
        });
      } else {
        await shopApi.saveProduct(api, draft.id, {
          name: draft.name, description: draft.description, kind: draft.kind, image_url: draft.image_url,
          in_shop: draft.in_shop, option_names: names,
        });
        for (const v of draft.variants) {
          if (v.price_id && v.removed) await shopApi.saveVariant(api, v.price_id, { is_active: false });
          else if (v.price_id) await shopApi.saveVariant(api, v.price_id, variantBody(v));
          else if (!v.removed) await shopApi.addVariant(api, draft.id, variantBody(v));
        }
      }
      setDraft(null);
      await load();
    } catch (e) {
      setFormError(errorWords(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleInShop = async (p: ShopProduct) => {
    try { await shopApi.saveProduct(api, p.id, { in_shop: !p.in_shop }); await load(); } catch (e) { setError(errorWords(e)); }
  };

  return (
    <Card title="Products" action={<button type="button" className="abtn abtn-sky" data-tour="shop-add-product" style={{ minHeight: 40 }} onClick={() => { setDraft(blankDraft()); setFormError(null); }}>Add a product</button>}>
      {error && <ErrorBanner message={error} />}
      {list === null && !error && <Loading message="Loading products…" />}
      {list && list.length === 0 && <EmptyPanel message="No products yet. Add one, and it is in OLIVER's catalog and your shop." />}
      {list && list.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ width: '100%', fontSize: 13 }} data-testid="shop-products">
            <thead><tr><th style={{ textAlign: 'left' }}>Product</th><th style={{ textAlign: 'left' }}>Kind</th><th style={{ textAlign: 'right' }}>Price</th><th style={{ textAlign: 'left' }}>Stock</th><th style={{ textAlign: 'left' }}>In the shop</th><th /></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      {p.image_url ? <img src={p.image_url} alt="" width={36} height={36} style={{ objectFit: 'cover', borderRadius: 6 }} /> : <span style={{ width: 36, height: 36, borderRadius: 6, background: '#F1F5F9', display: 'inline-block' }} />}
                      <div><strong>{p.name}</strong>{p.variants.length > 1 && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.variants.length} choices ({p.option_names.join(', ')})</div>}</div>
                    </div>
                  </td>
                  <td>{p.kind === 'digital' ? 'Digital' : 'Physical'}</td>
                  <td style={{ textAlign: 'right' }}>{priceRange(p)}</td>
                  <td>{stockWords(p)}</td>
                  <td>
                    <label style={{ display: 'inline-flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                      <input type="checkbox" checked={p.in_shop} onChange={() => void toggleInShop(p)} aria-label={`${p.name} in the shop`} />
                      {p.in_shop ? 'Yes' : 'No'}
                    </label>
                  </td>
                  <td style={{ textAlign: 'right' }}><button type="button" className="abtn shop-ghost" style={{ fontSize: 12, minHeight: 32 }} onClick={() => { setDraft(draftOf(p)); setFormError(null); }}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {draft && (
        <DetailsModal open onClose={() => setDraft(null)} eyebrow="Shop" title={draft.id ? `Edit ${draft.name || 'product'}` : 'Add a product'}>
          <ProductForm draft={draft} setDraft={setDraft} />
          {formError && <div style={{ marginTop: 12 }}><ErrorBanner message={formError} /></div>}
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 16 }}>
            <button type="button" className="abtn shop-ghost" onClick={() => setDraft(null)} disabled={saving}>Cancel</button>
            <button type="button" className="abtn abtn-sky" data-tour="shop-save-product" onClick={() => void save()} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
          </div>
        </DetailsModal>
      )}
    </Card>
  );
}

function ProductForm({ draft, setDraft }: { draft: Draft; setDraft: (d: Draft) => void }) {
  const names = optionNamesOf(draft);
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const setVariant = (i: number, patch: Partial<VariantRow>) => set({ variants: draft.variants.map((v, j) => (j === i ? { ...v, ...patch } : v)) });
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <label style={label}>Name<input style={input} value={draft.name} onChange={(e) => set({ name: e.target.value })} placeholder="Coffee mug" /></label>
      <label style={label}>Description<textarea style={{ ...input, minHeight: 80 }} value={draft.description} onChange={(e) => set({ description: e.target.value })} /></label>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', gap: 14, alignItems: 'center' }}>
          <legend style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Kind</legend>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="radio" name="kind" checked={draft.kind === 'physical'} onChange={() => set({ kind: 'physical' })} />Physical (shipped)</label>
          <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="radio" name="kind" checked={draft.kind === 'digital'} onChange={() => set({ kind: 'digital' })} />Digital (no shipping)</label>
        </fieldset>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={draft.in_shop} onChange={(e) => set({ in_shop: e.target.checked })} />Show it in the shop</label>
      </div>
      <label style={label}>Picture (web address)<input style={input} value={draft.image_url} onChange={(e) => set({ image_url: e.target.value })} placeholder="https://…" /></label>
      <label style={label}>Choices the buyer makes (optional, up to 3, separated by commas)<input style={input} value={draft.option_names} onChange={(e) => set({ option_names: e.target.value })} placeholder="Size, Color" /></label>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>{names.length ? 'Each choice and its price' : 'Price'}</div>
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ width: '100%', fontSize: 13 }}>
            <thead><tr>{names.map((n) => <th key={n} style={{ textAlign: 'left' }}>{n}</th>)}<th style={{ textAlign: 'left' }}>Price ($)</th><th style={{ textAlign: 'left' }}>Count stock</th><th style={{ textAlign: 'left' }}>Stock</th><th style={{ textAlign: 'left' }}>SKU</th><th /></tr></thead>
            <tbody>
              {draft.variants.map((v, i) => v.removed ? null : (
                <tr key={v.price_id || `new-${i}`}>
                  {names.map((n) => <td key={n}><input style={input} aria-label={n} value={v.options[n] || ''} onChange={(e) => setVariant(i, { options: { ...v.options, [n]: e.target.value } })} /></td>)}
                  <td><input style={{ ...input, maxWidth: 110 }} aria-label="Price" inputMode="decimal" value={v.price} onChange={(e) => setVariant(i, { price: e.target.value })} placeholder="12.50" /></td>
                  <td><input type="checkbox" aria-label="Count stock" checked={v.track_stock} onChange={(e) => setVariant(i, { track_stock: e.target.checked })} /></td>
                  <td><input style={{ ...input, maxWidth: 90 }} aria-label="Stock" inputMode="numeric" disabled={!v.track_stock} value={v.stock_qty} onChange={(e) => setVariant(i, { stock_qty: e.target.value })} /></td>
                  <td><input style={{ ...input, maxWidth: 120 }} aria-label="SKU" value={v.sku} onChange={(e) => setVariant(i, { sku: e.target.value })} /></td>
                  <td>{draft.variants.filter((x) => !x.removed).length > 1 && <button type="button" className="abtn shop-ghost" style={{ fontSize: 12, minHeight: 32 }} onClick={() => setVariant(i, { removed: true })}>Remove</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {names.length > 0 && <button type="button" className="abtn shop-ghost" style={{ marginTop: 8, fontSize: 12, minHeight: 36 }} onClick={() => set({ variants: [...draft.variants, { options: {}, price: '', track_stock: false, stock_qty: '', sku: '' }] })}>Add a choice</button>}
        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '8px 0 0' }}>A changed price starts a new price from now on; orders already paid keep the price they were paid at.</p>
      </div>
    </div>
  );
}
