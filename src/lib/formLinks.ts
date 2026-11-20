// src/lib/formLinks.ts — the public addresses of a SPARK form.
//
// A SPARK form's hosted page, its submit address and its QR code are served by
// LUMEN-API, never by the Portal. Until 20 Nov 2026 the form builder built them
// from the Portal's own address (window.location.origin), so "Copy" handed the
// business a link that opened the Portal's sign-in page and the QR code was a
// broken image; the Forms list's Hosted button used a bare /api/v1 path and a
// literal "tenant" in place of the business (D-SPARK-FORM-LINKS-PORTAL-HOST).
// One place builds them, from the LUMEN-API base the rest of SPARK uses.

export interface FormLinkRow {
  id: string | number;
  tenant_id?: string | null;
  slug?: string | null;
}

export interface FormLinks {
  /** The page to share or iframe: the slug address when the form has a slug and we know its business. */
  hosted: string;
  /** Where an embedded widget POSTs. */
  submit: string;
  /** The QR code image (LUMEN encodes the hosted address in it). */
  qr: string;
}

export function formLinks(apiBase: string, form: FormLinkRow): FormLinks {
  const base = String(apiBase || "").replace(/\/+$/, "");
  const id = encodeURIComponent(String(form.id));
  const numbered = `${base}/api/v1/forms/${id}/hosted`;
  const hosted = form.slug && form.tenant_id
    ? `${base}/api/v1/f/${encodeURIComponent(form.tenant_id)}/${encodeURIComponent(form.slug)}`
    : numbered;
  return {
    hosted,
    submit: `${base}/api/v1/forms/${id}/submit`,
    qr: `${base}/api/v1/forms/${id}/qr.svg?size=200`,
  };
}
