/**
 * lib/shopApi.ts — ARION > Website > Shop's calls to OLIVER (oliver-api /shop).
 *
 * The Shop and donations run on OLIVER Payments (SCOPE_ARION_REDESIGN step 6):
 * products ARE OLIVER's catalog, orders ARE OLIVER invoices, refunds are
 * OLIVER's own invoice Refund. These are thin typed wrappers over the bound
 * OLIVER client (hooks/useOliverApi), so the page has one place for its shapes.
 */

export interface ShopSettings {
  tenant_id: string;
  shop_key: string | null;
  is_open: boolean;
  currency: string;
  ship_flat_cents: number | null;
  ship_free_over_cents: number | null;
  ship_countries: string;
  collect_tax: boolean;
  site_origins: string | null;
  site_origins_list: string[];
  donations_enabled: boolean;
  donation_org_name: string | null;
  donation_amounts: number[];
  donation_monthly: boolean;
  donation_cover_default: boolean;
}

export interface ShopStatus {
  business_name: string | null;
  payments: { on: boolean; connected: boolean; charges_enabled: boolean; details_submitted?: boolean; platform_account: boolean };
  hestia: { has: boolean; readable?: boolean; charity_rate_status?: string; warning?: string | null; is_nonprofit_rate_approved?: boolean };
  settings: ShopSettings;
  public_base: string;
  fees_line: string;
  /** "Gifts, every plan: 2.9% + 35¢ per gift" (13 Nov 2026); absent from an older API. */
  gift_fees_line?: string;
  fees_link_label: string;
  fees_href: string;
}

export interface ShopVariant {
  price_id: string;
  price_cents: number;
  currency: string;
  options: Record<string, string>;
  label: string | null;
  sku: string | null;
  track_stock: boolean;
  stock_qty: number | null;
}

export interface ShopProduct {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  kind: "physical" | "digital";
  in_shop: boolean;
  is_active: boolean;
  slug: string | null;
  category_id: string | null;
  category_name: string | null;
  option_names: string[];
  variants: ShopVariant[];
}

export interface ShopOrderLine { name: string; variant?: string; qty: number; unit_cents: number; total_cents: number }

export interface ShopOrder {
  order_id: string;
  kind: "shop" | "donation";
  status: string;
  display_status: "open" | "paid" | "expired" | "refunded" | "partially_refunded";
  frequency: "once" | "month";
  subtotal_cents: number;
  shipping_cents: number;
  tax_cents: number;
  discount_cents: number;
  total_cents: number | null;
  gift_cents: number | null;
  cover_cents: number;
  discount_code: string | null;
  buyer_email: string | null;
  buyer_name: string | null;
  needs_shipping: boolean;
  fulfillment_status: "unfulfilled" | "fulfilled" | "not_needed";
  contact_id: string | null;
  invoice_id: string | null;
  invoice_number: string | null;
  total_refunded: number | null;
  created_at: string;
  paid_at: string | null;
  lines: ShopOrderLine[];
  shipping: { name?: string; address?: Record<string, string> } | null;
}

export interface DiscountCode { id: string; code: string; active: boolean; times_redeemed: number; max_redemptions: number | null; percent_off: number | null; amount_off_cents: number | null }

type Api = {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  patch: <T>(path: string, body: unknown) => Promise<T>;
  put: <T>(path: string, body: unknown) => Promise<T>;
};

export const shopApi = {
  status: (api: Api) => api.get<ShopStatus>("/shop/status"),
  saveSettings: (api: Api, body: Record<string, unknown>) => api.put<ShopSettings>("/shop/settings", body),
  products: (api: Api) => api.get<ShopProduct[]>("/shop/products"),
  addProduct: (api: Api, body: Record<string, unknown>) => api.post<{ id: string; slug: string; price_ids: string[] }>("/shop/products", body),
  saveProduct: (api: Api, id: string, body: Record<string, unknown>) => api.patch<void>(`/shop/products/${id}`, body),
  addVariant: (api: Api, id: string, body: Record<string, unknown>) => api.post<{ price_id: string }>(`/shop/products/${id}/variants`, body),
  saveVariant: (api: Api, priceId: string, body: Record<string, unknown>) => api.patch<{ price_id: string }>(`/shop/variants/${priceId}`, body),
  orders: (api: Api, kind: "shop" | "donation", status = "paid") => api.get<ShopOrder[]>(`/shop/orders?kind=${kind}&status=${status}`),
  fulfill: (api: Api, id: string, fulfilled: boolean) => api.post<{ fulfillment_status: string }>(`/shop/orders/${id}/fulfill`, { fulfilled }),
  /** OLIVER's own invoice Refund: the order is an OLIVER invoice. */
  refund: (api: Api, invoiceId: string, amountDollars?: number) => api.post<unknown>(`/invoices/${invoiceId}/refund`, amountDollars != null ? { amount: amountDollars } : {}),
  codes: (api: Api) => api.get<DiscountCode[]>("/shop/discount-codes"),
  addCode: (api: Api, body: Record<string, unknown>) => api.post<DiscountCode>("/shop/discount-codes", body),
  stopCode: (api: Api, id: string) => api.post<DiscountCode>(`/shop/discount-codes/${id}/deactivate`, {}),
};

/** "$12.50" */
export function dollars(cents: number | null | undefined): string {
  const c = Math.round(Number(cents) || 0);
  return `$${(c / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "12.50" for a money field from cents ("" for none). */
export function centsToField(cents: number | null | undefined): string {
  return cents == null ? "" : (Math.round(cents) / 100).toFixed(2);
}

/** cents from a money field ("$1,250.50" -> 125050; "" -> null; NaN when not money). */
export function fieldToCents(v: string): number | null {
  const t = String(v || "").trim().replace(/[$,\s]/g, "");
  if (!t) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return NaN;
  return Math.round(Number(t) * 100);
}

/** The words an owner reads for an order's state. */
export function orderStatusWords(o: Pick<ShopOrder, "display_status" | "kind" | "fulfillment_status">): string {
  switch (o.display_status) {
    case "paid": return o.kind === "shop" && o.fulfillment_status === "unfulfilled" ? "Paid, to ship" : o.kind === "shop" && o.fulfillment_status === "fulfilled" ? "Paid, shipped" : "Paid";
    case "refunded": return "Refunded";
    case "partially_refunded": return "Partly refunded";
    case "expired": return "Left at checkout";
    default: return "At checkout";
  }
}
