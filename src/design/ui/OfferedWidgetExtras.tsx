/**
 * design/ui/OfferedWidgetExtras.tsx — the right panel's own controls for the
 * offer file's widgets (design/widgets/offered.ts, 26 Nov 2026), in the
 * widget's Content tab:
 *
 *   Custom field         the Field picker (only the fields that work where
 *                        the widget is: a web page keeps a business fact, an
 *                        email also has the contact's), which fills the value
 *                        from the business's own details when one is picked,
 *                        and "Fill from my business details" to read it again.
 *   Product cards and    "Add from my shop": tick products of the OLIVER shop
 *   Product line items   and they become rows; the page keeps what was picked.
 *   Login                "Use my customer app": the sign-in address of the
 *                        business's own customer app.
 *
 * Nothing here decides a look; it only fills the widget's own fields.
 */
import { useState } from "react";
import type { ModeId, SlotRecord, SlotValue, WidgetNode } from "../schema";
import { getShopContext } from "../shopContext";
import { CUSTOM_FIELDS, customFieldOf, productLines, productRows } from "../widgets/offered";
import { bookingAddress, payChoices } from "../widgets/ported";
import { useBusinessFactsReader } from "../../lib/businessContact";
import { useOliverApi } from "../../hooks/useOliverApi";
import { BRAND } from "../../config/brand";
import { field, label, smallBtn } from "./SlotEditors";

const note: React.CSSProperties = { fontSize: 11, color: "#64748B" };
const rowsOf = (v: unknown): SlotRecord[] => (Array.isArray(v) ? (v as SlotRecord[]) : []);

/** The Custom field's Field: a pick fills the value with the business's own detail (never the last field's). */
export function CustomFieldPicker({ w, mode, onPick }: { w: WidgetNode; mode: ModeId; onPick: (field: string, value: string) => void }) {
  const read = useBusinessFactsReader();
  const where = mode === "email" ? "email" : "website";
  const choices = CUSTOM_FIELDS.filter((f) => f.where.includes(where));
  const current = String(w.content.field ?? "business.name");
  return (
    <label style={label} data-testid="ds-custom-field-pick">Field
      <select style={field} value={choices.some((f) => f.key === current) ? current : choices[0].key}
        onChange={(e) => {
          const key = e.target.value;
          if (customFieldOf(key).personal) { onPick(key, ""); return; }
          // The value is the business's own detail for the picked field; empty when the profile has none.
          read().then((facts) => onPick(key, facts[key] ?? ""), () => onPick(key, ""));
        }}>
        {choices.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
      </select>
      <span style={{ ...note, fontWeight: 400 }}>{mode === "email"
        ? "A contact's field is filled for each person when the email is sent. A business field is the same for everyone."
        : "A page keeps the value shown below. If your details change, press Fill from my business details and publish again."}</span>
    </label>
  );
}

function ShopAdd({ w, lines, onSlot }: { w: WidgetNode; lines: boolean; onSlot: (key: string, v: SlotValue) => void }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const products = getShopContext().products ?? [];
  const noun = lines ? "line" : "card";
  if (!open) {
    return (
      <div style={{ display: "grid", gap: 4 }}>
        <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-shop-add" onClick={() => { setPicked(new Set()); setOpen(true); }}>Add from my shop</button>
        <span style={note}>Pick products from your shop and each becomes a {noun} you can still change.</span>
      </div>
    );
  }
  const add = () => {
    const chosen = products.filter((p) => picked.has(p.id));
    const fresh = lines ? productLines(chosen) : productRows(chosen);
    // The placeholder a new widget starts with goes once real rows arrive.
    const keep = rowsOf(w.content.items).filter((r) => String(r.title ?? r.name ?? "") !== "Your product or service");
    onSlot("items", [...keep, ...fresh] as unknown as SlotValue);
    setOpen(false);
  };
  return (
    <div data-testid="ds-shop-picker" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", minWidth: 0, boxSizing: "border-box", gap: 6, padding: 8, border: "1px solid #CBD5E1", borderRadius: 6, background: "#F8FAFC" }}>
      <strong style={{ fontSize: 12 }}>Your shop's products</strong>
      {products.length === 0 ? (
        <span style={note} data-testid="ds-shop-none">No shop products found for this business. Type your {noun}s in the list, or add products under Digital Presence, then Website, then Shop, and open this page again.</span>
      ) : (
        <div style={{ display: "grid", gap: 4, maxHeight: 200, overflowY: "auto" }}>
          {products.map((p) => (
            <label key={p.id} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, color: "#0F172A" }}>
              <input type="checkbox" checked={picked.has(p.id)} onChange={(e) => { const n = new Set(picked); if (e.target.checked) n.add(p.id); else n.delete(p.id); setPicked(n); }} />
              <span>{p.name}</span>
            </label>
          ))}
        </div>
      )}
      <div style={{ display: "flex", gap: 6 }}>
        {products.length > 0 && <button type="button" disabled={!picked.size} style={{ ...smallBtn, background: picked.size ? "#0F1F2A" : "#E2E8F0", color: picked.size ? "#fff" : "#64748B" }} data-testid="ds-shop-add-go" onClick={add}>{picked.size ? `Add ${picked.size} ${noun}${picked.size === 1 ? "" : "s"}` : `Add ${noun}s`}</button>}
        <button type="button" style={smallBtn} onClick={() => setOpen(false)}>{products.length ? "Cancel" : "Close"}</button>
      </div>
    </div>
  );
}

function FillBusiness({ w, onSlot, say }: { w: WidgetNode; onSlot: (key: string, v: SlotValue) => void; say: (m: string) => void }) {
  const read = useBusinessFactsReader();
  const f = customFieldOf(String(w.content.field ?? "business.name"));
  if (f.personal) return null;
  const what = f.label.replace(/^[^:]+:\s*/, "");
  return (
    <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-custom-field-fill"
      onClick={() => {
        read().then((facts) => {
          const v = facts[f.key];
          if (v) { onSlot("value", v); say(`Filled from your business details: ${v}`); }
          else say(`Your business details have no ${what} yet. Type it in Value here, or add it under your Account menu (top right), then Business settings, then Business Profile.`);
        }, () => say("Your business details could not be read just now. Type the value here, or try again."));
      }}>Fill from my business details</button>
  );
}

function UseCustomerApp({ onSlot, say, words }: { onSlot: (key: string, v: SlotValue) => void; say: (m: string) => void; words?: string }) {
  const { get, ready } = useOliverApi();
  const [busy, setBusy] = useState(false);
  const notYet = "Your customer app is not set up yet. Open Invoicing & Administration, then Customers, then Customer & Crew Portals, publish your customer portal, and press this again. Until then this stays off your live page.";
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <button type="button" disabled={busy || !ready} style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-login-use-app"
        onClick={async () => {
          setBusy(true);
          try {
            const hub = await get<{ customer?: { subdomain_slug?: string | null; is_published?: boolean } }>("/portals/hub");
            const slug = String(hub?.customer?.subdomain_slug ?? "").trim();
            if (!slug || hub?.customer?.is_published === false) { say(notYet); return; }
            const href = `https://${BRAND.customerAppHost}/${slug}/`;
            onSlot("link", { href } as unknown as SlotValue);
            say(`Sign-in address set: ${href}`);
          } catch { say(notYet); } finally { setBusy(false); }
        }}>{busy ? "Looking…" : "Use my customer app"}</button>
      <span style={note}>{words ?? "The button sends customers to your customer app's own sign-in page. Your website never takes a password."}</span>
    </div>
  );
}

/* ── Ported from the older WordPress-page builder (Gate D, 26 Nov 2026; design/widgets/ported.ts) ────────── */

const NO_BOOKING = "You have no booking page yet. Open Invoicing & Administration, then Customers, then Booking, make your booking page, and press this again. Until then this stays off your live page.";

/** "Use my booking page": fills a link with the business's OLIVER booking page. */
function UseBookingPage({ slotKey, onSlot, say, words }: { slotKey: string; onSlot: (key: string, v: SlotValue) => void; say: (m: string) => void; words?: string }) {
  const { get, ready } = useOliverApi();
  const [busy, setBusy] = useState(false);
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <button type="button" disabled={busy || !ready} style={{ ...smallBtn, justifySelf: "start" }} data-testid={`ds-use-booking-${slotKey}`}
        onClick={async () => {
          setBusy(true);
          try {
            const href = bookingAddress(await get<unknown>("/booking/pages"));
            if (!href) { say(NO_BOOKING); return; }
            onSlot(slotKey, { href } as unknown as SlotValue);
            say(`Booking page address set: ${href}`);
          } catch { say(NO_BOOKING); } finally { setBusy(false); }
        }}>{busy ? "Looking…" : "Use my booking page"}</button>
      <span style={note}>{words ?? "The button sends people to your OLIVER booking page, where they pick a service and a time."}</span>
    </div>
  );
}

/** "Fill from my business details" for the OLIVER invoice: name, phone and email, each only when the profile has it. */
function FillInvoiceBusiness({ onSlots, say }: { onSlots: (patch: Record<string, SlotValue>) => void; say: (m: string) => void }) {
  const read = useBusinessFactsReader();
  return (
    <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-invoice-fill"
      onClick={() => {
        read().then((facts) => {
          const got: string[] = [];
          const patch: Record<string, SlotValue> = {};
          for (const [slotKey, fact, what] of [["name", "business.name", "name"], ["phone", "business.phone", "phone"], ["email", "business.email", "email"]] as const) {
            if (facts[fact]) { patch[slotKey] = facts[fact]; got.push(what); }
          }
          // One change for all three, so one Undo takes them back (and none overwrites another).
          if (got.length) onSlots(patch);
          say(got.length ? `Filled from your business details: ${got.join(", ")}.` : "Your business details have no name, phone or email yet. Type them here, or add them under your Account menu (top right), then Business settings, then Business Profile.");
        }, () => say("Your business details could not be read just now. Type them here, or try again."));
      }}>Fill from my business details</button>
  );
}

/** "Pick from my shop": the ONE thing a Pay button sells (a price of the OLIVER shop). */
function PickFromShop({ w, onSlots }: { w: WidgetNode; onSlots: (patch: Record<string, SlotValue>) => void }) {
  const [open, setOpen] = useState(false);
  const shop = getShopContext();
  const choices = payChoices(shop.products ?? []);
  const current = String(w.content.price ?? "");
  const now = choices.find((c) => c.price === current);
  if (!open) {
    return (
      <div style={{ display: "grid", gap: 4 }}>
        <span style={{ ...note, color: "#0F172A" }} data-testid="ds-pay-now">{current ? `It sells: ${now ? `${now.name}, ${now.amount}` : String(w.content.name ?? "") || "a product of your shop"}` : "Nothing picked yet."}</span>
        <button type="button" style={{ ...smallBtn, justifySelf: "start" }} data-testid="ds-pay-pick" onClick={() => setOpen(true)}>Pick from my shop</button>
        <span style={note}>The buyer pays your shop's own price by card on OLIVER Payments. Shipping and tax are added at checkout, as in your shop.</span>
      </div>
    );
  }
  return (
    <div data-testid="ds-pay-picker" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", minWidth: 0, boxSizing: "border-box", gap: 6, padding: 8, border: "1px solid #CBD5E1", borderRadius: 6, background: "#F8FAFC" }}>
      <strong style={{ fontSize: 12 }}>What does this button sell?</strong>
      {choices.length === 0 ? (
        <span style={note} data-testid="ds-pay-none">No shop products found for this business. Add products under Digital Presence, then Website, then Shop, and open this page again.</span>
      ) : (
        <div style={{ display: "grid", gap: 4, maxHeight: 220, overflowY: "auto" }}>
          {choices.map((c) => (
            <label key={c.price} style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 12, color: "#0F172A" }}>
              <input type="radio" name={`${w.id}-pay`} checked={c.price === current}
                // The page keeps the shop it sells from, so a publish made on a schedule (with nobody in the Studio) still knows it.
                onChange={() => { onSlots({ price: c.price, name: c.name, amount: c.amount, ...(shop.shopKey && shop.apiBase ? { shop: shop.shopKey, api: shop.apiBase } : {}) }); setOpen(false); }} />
              <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{c.name} <b>{c.amount}</b></span>
            </label>
          ))}
        </div>
      )}
      <button type="button" style={{ ...smallBtn, justifySelf: "start" }} onClick={() => setOpen(false)}>{choices.length ? "Cancel" : "Close"}</button>
    </div>
  );
}

/** The extra controls under a widget's Content fields; nothing for any other widget. */
export function OfferedExtras({ w, mode, onSlot, onSlots, say }: { w: WidgetNode; mode: ModeId; onSlot: (key: string, v: SlotValue) => void; onSlots: (patch: Record<string, SlotValue>) => void; say: (m: string) => void }) {
  if (w.type === "book-now") return <UseBookingPage slotKey="link" onSlot={onSlot} say={say} words={mode === "email" ? "The button sends readers to your OLIVER booking page, where they pick a service and a time." : undefined} />;
  if (w.type === "oliver-invoice") return (
    <div style={{ display: "grid", gap: 8 }}>
      <FillInvoiceBusiness onSlots={onSlots} say={say} />
      <UseCustomerApp onSlot={onSlot} say={say} words="Your customers see and pay their invoices in your customer app, after they sign in. This card is the door to it." />
      <UseBookingPage slotKey="bookAgainLink" onSlot={onSlot} say={say} words="Fills the Book again address with your OLIVER booking page." />
    </div>
  );
  if (w.type === "pay-button") return <PickFromShop w={w} onSlots={onSlots} />;
  if (w.type === "product-cards") return <ShopAdd w={w} lines={false} onSlot={onSlot} />;
  if (w.type === "product-line-items") return <ShopAdd w={w} lines onSlot={onSlot} />;
  if (w.type === "custom-field") return <FillBusiness w={w} onSlot={onSlot} say={say} />;
  if (w.type === "login" && mode === "website") return <UseCustomerApp onSlot={onSlot} say={say} />;
  return null;
}

export const OFFERED_EXTRA_TYPES: ReadonlySet<string> = new Set(["product-cards", "product-line-items", "custom-field", "login", "book-now", "oliver-invoice", "pay-button"]);
