import React from 'react';
import { Card, DetailsModal, EmptyPanel, ErrorBanner, Loading } from '../../../components/Ui';
import { useOliverApi } from '../../../../hooks/useOliverApi';
import { shopApi, dollars, orderStatusWords, type ShopOrder } from '../../../../lib/shopApi';

/**
 * Website > Shop > Orders — every website order and gift. Each paid one IS an
 * OLIVER invoice (its number is shown), with OLIVER's receipt; a refund is
 * OLIVER's own invoice Refund, so the books, the receipt and the customer's
 * record all agree.
 */
const KINDS = [{ id: 'shop', label: 'Orders' }, { id: 'donation', label: 'Gifts' }] as const;
const STATUSES = [{ id: 'paid', label: 'Paid' }, { id: 'open', label: 'At checkout now' }, { id: 'expired', label: 'Left at checkout' }] as const;

function when(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function errorWords(e: unknown): string {
  const err = e as { body?: { message?: string; error?: string } } | null;
  return err?.body?.message || (typeof err?.body?.error === 'string' && err.body.error.length > 20 ? err.body.error : '') || 'That did not work just now. Try again in a minute.';
}

function itemsLine(o: ShopOrder): string {
  if (o.kind === 'donation') return o.frequency === 'month' ? 'Monthly gift' : 'Gift';
  return o.lines.map((l) => `${l.qty} × ${l.name}${l.variant ? ` (${l.variant})` : ''}`).join(', ');
}

export function ShopOrders() {
  const api = useOliverApi();
  const [kind, setKind] = React.useState<'shop' | 'donation'>('shop');
  const [status, setStatus] = React.useState<'paid' | 'open' | 'expired'>('paid');
  const [list, setList] = React.useState<ShopOrder[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState<ShopOrder | null>(null);

  const load = React.useCallback(async () => {
    setList(null);
    try { setList(await shopApi.orders(api, kind, status)); setError(null); } catch (e) { setError(errorWords(e)); setList([]); }
  }, [api, kind, status]);
  React.useEffect(() => { if (api.ready) void load(); }, [api.ready, load]);

  return (
    <Card title="Orders">
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 12, alignItems: 'center' }}>
        <div role="group" aria-label="Orders or gifts" style={{ display: 'flex', gap: 6 }}>
          {KINDS.map((k) => (
            <button key={k.id} type="button" className={`abtn${kind === k.id ? ' abtn-sky' : ' shop-ghost'}`} aria-pressed={kind === k.id} data-tour={`shop-orders-${k.id}`} style={{ minHeight: 36, fontSize: 13 }} onClick={() => setKind(k.id)}>{k.label}</button>
          ))}
        </div>
        <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center' }}>Show
          <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} style={{ font: 'inherit', padding: '6px 8px', borderRadius: 8, border: '1px solid #CBD5E1', minHeight: 36 }}>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
      </div>
      {error && <ErrorBanner message={error} />}
      {list === null && <Loading message="Loading…" />}
      {list && list.length === 0 && !error && (
        <EmptyPanel message={status === 'paid' ? (kind === 'shop' ? 'No orders yet. When someone buys from your website, the order is here and in OLIVER.' : 'No gifts yet. When someone gives on your website, the gift is here and in OLIVER.') : 'Nothing here.'} />
      )}
      {list && list.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ width: '100%', fontSize: 13 }} data-testid="shop-orders">
            <thead><tr><th style={{ textAlign: 'left' }}>When</th><th style={{ textAlign: 'left' }}>{kind === 'shop' ? 'Buyer' : 'Donor'}</th><th style={{ textAlign: 'left' }}>{kind === 'shop' ? 'Items' : 'Gift'}</th><th style={{ textAlign: 'right' }}>Total</th><th style={{ textAlign: 'left' }}>State</th><th style={{ textAlign: 'left' }}>OLIVER invoice</th></tr></thead>
            <tbody>
              {list.map((o) => (
                <tr key={o.order_id} onClick={() => setOpen(o)} style={{ cursor: 'pointer' }}>
                  <td>{when(o.paid_at || o.created_at)}</td>
                  <td>{o.buyer_name || o.buyer_email || '—'}{o.buyer_name && o.buyer_email && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{o.buyer_email}</div>}</td>
                  <td>{itemsLine(o)}</td>
                  <td style={{ textAlign: 'right' }}>{dollars(o.total_cents ?? o.subtotal_cents)}</td>
                  <td>{orderStatusWords(o)}</td>
                  <td>{o.invoice_number || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && <OrderDetail order={open} onClose={() => setOpen(null)} onChanged={async () => { setOpen(null); await load(); }} />}
    </Card>
  );
}

function OrderDetail({ order, onClose, onChanged }: { order: ShopOrder; onClose: () => void; onChanged: () => Promise<void> }) {
  const api = useOliverApi();
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [askRefund, setAskRefund] = React.useState(false);
  const paid = order.display_status === 'paid' || order.display_status === 'partially_refunded';
  const refundable = Math.max(0, (order.total_cents ?? 0) - Math.round(Number(order.total_refunded || 0) * 100));
  const addr = order.shipping?.address;

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true); setError(null);
    try { await fn(); await onChanged(); } catch (e) { setError(errorWords(e)); setBusy(false); }
  };

  return (
    <DetailsModal open onClose={onClose} eyebrow={order.kind === 'shop' ? 'Order' : 'Gift'} title={`${order.buyer_name || order.buyer_email || 'Website'} · ${dollars(order.total_cents ?? order.subtotal_cents)}`}>
      <div style={{ display: 'grid', gap: 14, fontSize: 14 }} data-testid="shop-order-detail">
        <div><strong>{orderStatusWords(order)}</strong>{order.invoice_number && <> · OLIVER invoice {order.invoice_number}</>}{order.paid_at && <> · paid {when(order.paid_at)}</>}</div>
        <table className="data-table" style={{ width: '100%', fontSize: 13 }}>
          <tbody>
            {order.kind === 'shop' ? order.lines.map((l, i) => (
              <tr key={i}><td>{l.qty} × {l.name}{l.variant ? ` (${l.variant})` : ''}</td><td style={{ textAlign: 'right' }}>{dollars(l.total_cents)}</td></tr>
            )) : (
              <tr><td>{order.frequency === 'month' ? 'Monthly gift' : 'Gift'}</td><td style={{ textAlign: 'right' }}>{dollars(order.gift_cents)}</td></tr>
            )}
            {order.kind === 'donation' && order.cover_cents > 0 && <tr><td>The donor covered the fees</td><td style={{ textAlign: 'right' }}>{dollars(order.cover_cents)}</td></tr>}
            {order.shipping_cents > 0 && <tr><td>Shipping</td><td style={{ textAlign: 'right' }}>{dollars(order.shipping_cents)}</td></tr>}
            {order.discount_cents > 0 && <tr><td>Discount{order.discount_code ? ` (${order.discount_code})` : ''}</td><td style={{ textAlign: 'right' }}>−{dollars(order.discount_cents)}</td></tr>}
            {order.tax_cents > 0 && <tr><td>Sales tax</td><td style={{ textAlign: 'right' }}>{dollars(order.tax_cents)}</td></tr>}
            <tr><td><strong>Total</strong></td><td style={{ textAlign: 'right' }}><strong>{dollars(order.total_cents ?? order.subtotal_cents)}</strong></td></tr>
            {Number(order.total_refunded || 0) > 0 && <tr><td>Refunded</td><td style={{ textAlign: 'right' }}>−{dollars(Math.round(Number(order.total_refunded) * 100))}</td></tr>}
          </tbody>
        </table>
        {order.needs_shipping && addr && (
          <div><div style={{ fontWeight: 600 }}>Ship to</div>{order.shipping?.name}<br />{[addr.line1, addr.line2].filter(Boolean).join(', ')}<br />{[addr.city, addr.state, addr.postal_code].filter(Boolean).join(' ')} {addr.country}</div>
        )}
        {error && <ErrorBanner message={error} />}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {order.kind === 'shop' && order.needs_shipping && paid && (
            <button type="button" className="abtn shop-ghost" disabled={busy} data-tour="shop-order-shipped"
              onClick={() => void act(() => shopApi.fulfill(api, order.order_id, order.fulfillment_status !== 'fulfilled'))}>
              {order.fulfillment_status === 'fulfilled' ? 'Mark not shipped' : 'Mark shipped'}
            </button>
          )}
          {paid && order.invoice_id && refundable > 0 && !askRefund && (
            <button type="button" className="abtn shop-ghost" disabled={busy} data-tour="shop-order-refund" onClick={() => setAskRefund(true)}>Refund…</button>
          )}
        </div>
        {askRefund && order.invoice_id && (
          <div role="alertdialog" aria-label="Refund" style={{ border: '1px solid #FCA5A5', background: '#FEF2F2', borderRadius: 10, padding: 12, display: 'grid', gap: 8 }}>
            <div>Refund {dollars(refundable)} to {order.buyer_name || order.buyer_email || 'the buyer'}? It goes back to their card through OLIVER, and they get an email. This cannot be undone.</div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button type="button" className="abtn shop-ghost" disabled={busy} onClick={() => setAskRefund(false)}>Keep it</button>
              <button type="button" className="abtn abtn-sky" disabled={busy} data-tour="shop-order-refund-confirm"
                onClick={() => void act(() => shopApi.refund(api, order.invoice_id as string, refundable / 100))}>
                {busy ? 'Refunding…' : `Refund ${dollars(refundable)}`}
              </button>
            </div>
          </div>
        )}
      </div>
    </DetailsModal>
  );
}
