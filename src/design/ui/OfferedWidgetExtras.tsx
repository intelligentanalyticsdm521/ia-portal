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

function UseCustomerApp({ onSlot, say }: { onSlot: (key: string, v: SlotValue) => void; say: (m: string) => void }) {
  const { get, ready } = useOliverApi();
  const [busy, setBusy] = useState(false);
  const notYet = "Your customer app is not set up yet. Open Invoicing & Administration, then Customers, then Customer & Crew Portals, publish your customer portal, and press this again. Until then this Login box stays off your live page.";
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
      <span style={note}>The button sends customers to your customer app's own sign-in page. Your website never takes a password.</span>
    </div>
  );
}

/** The extra controls under a widget's Content fields; nothing for any other widget. */
export function OfferedExtras({ w, mode, onSlot, say }: { w: WidgetNode; mode: ModeId; onSlot: (key: string, v: SlotValue) => void; say: (m: string) => void }) {
  if (w.type === "product-cards") return <ShopAdd w={w} lines={false} onSlot={onSlot} />;
  if (w.type === "product-line-items") return <ShopAdd w={w} lines onSlot={onSlot} />;
  if (w.type === "custom-field") return <FillBusiness w={w} onSlot={onSlot} say={say} />;
  if (w.type === "login" && mode === "website") return <UseCustomerApp onSlot={onSlot} say={say} />;
  return null;
}

export const OFFERED_EXTRA_TYPES: ReadonlySet<string> = new Set(["product-cards", "product-line-items", "custom-field", "login"]);
