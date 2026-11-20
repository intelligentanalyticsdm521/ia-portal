// The job's own lines, as the first lines of an invoice made from that job.
//
// D-INVOICE-FROM-JOB-BLANK-LINES (found clicking the money loop on review/1117,
// Summit Lawn & Landscape, 20 Nov 2026): Job > Quick actions > + Create invoice
// opened New invoice > From a completed job with "Gutter cleaning - Dana
// Whitfield (completed)" picked and ONE BLANK line at $0.00; the job's $150 line
// had to be typed again. The form now reads GET /jobs/:id/line-items and starts
// from them, while the owner has not typed anything yet.

export interface JobLineRow {
  description?: string | null;
  quantity?: number | string | null;
  unitPrice?: number | string | null;
  unit_price?: number | string | null;
  serviceOfferingId?: string | null;
  service_offering_id?: string | null;
  discountType?: string | null;
  discountValue?: number | string | null;
}

export interface InvoiceLineFromJob {
  description: string;
  quantity: number;
  unit_price: number;
  is_tax: false;
  service_offering_id?: string;
  discount?: { mode: "percent" | "amount"; value: string; couponId: string };
}

/** The job's lines as invoice lines (a job line's own discount rides along). PURE. */
export function jobLinesToInvoiceLines(rows: JobLineRow[] | { data?: JobLineRow[] } | null | undefined): InvoiceLineFromJob[] {
  const list = Array.isArray(rows) ? rows : (rows && Array.isArray(rows.data) ? rows.data : []);
  return list
    .filter((r) => String(r?.description || "").trim())
    .map((r) => {
      const qty = Number(r.quantity ?? 1);
      const price = Number(r.unitPrice ?? r.unit_price ?? 0);
      const offering = r.serviceOfferingId || r.service_offering_id || undefined;
      const dv = Number(r.discountValue ?? 0);
      const line: InvoiceLineFromJob = {
        description: String(r.description).trim(),
        quantity: Number.isFinite(qty) && qty > 0 ? qty : 1,
        unit_price: Number.isFinite(price) ? price : 0,
        is_tax: false,
        ...(offering ? { service_offering_id: String(offering) } : {}),
      };
      if (dv > 0 && (r.discountType === "percent" || r.discountType === "fixed")) {
        line.discount = { mode: r.discountType === "percent" ? "percent" : "amount", value: String(dv), couponId: "" };
      }
      return line;
    });
}

/** Nothing typed yet: one line with no words and no price. PURE. */
export function untouchedLines(items: Array<{ description?: string; unit_price?: number | string }>): boolean {
  return items.length === 1 && !String(items[0].description || "").trim() && !Number(items[0].unit_price || 0);
}
