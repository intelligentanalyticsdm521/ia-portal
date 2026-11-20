// PublicFeesPage — /fees, the payment fee numbers with no sign-in.
//
// The public pricing page says "OLIVER Payments — free. Fees apply on payments
// received." and links "See fees" here (Brandon, 21 Oct 2026: the NUMBERS
// appear on the Fees page only). The signed-in Fees page (/app/services/
// oliver_fees) could not be opened by a visitor who has not signed up
// (SCOPE_ARION_REDESIGN step 1 defect, 22 Oct 2026). Same numbers, one
// source: oliver-api GET /public/fees (lib/iaFee.js feeBreakdown). Our fee is
// shown as ours with its cap, Stripe's processing as Stripe's, never blended.
// 18 Nov 2026 (pricing v12.75): the rates are marketed ALL-IN, so each plan's
// row leads with the all-in rate per card payment, then the split. No caps.
// 20 Nov 2026 (Brandon's Pricing walk, 18 Nov: "it should just show the total
// fees and not the stripe vs our fees structure"): ONE total per plan and per
// sale or gift, like getida.ai; the split columns are gone; the free plan is Free.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { tierDisplayName } from "../../lib/tierLabels";
import { publicFeeRows, shopFeeRows, giftFeeRow, type PublicFeesBody } from "../../lib/publicFees";

const OLIVER_API_BASE =
  (import.meta.env.VITE_OLIVER_API_BASE as string) ||
  "https://app-oliver-api-prod-eaffhyhqgrgbcfh0.centralus-01.azurewebsites.net";

const INK = "#0B1C24";
const MUTED = "#5A7A8A";

export function PublicFeesPage() {
  const [body, setBody] = useState<PublicFeesBody | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.title = "Payment fees";
    let alive = true;
    fetch(`${OLIVER_API_BASE}/public/fees`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => { if (alive) setBody(j?.data || null); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  const rows = body ? publicFeeRows(body) : [];
  // The Shop by ARION plan, then gifts: one fee on every plan (13 Nov 2026).
  const giftRow = body ? giftFeeRow(body) : null;
  const shopRows = body ? [...shopFeeRows(body), ...(giftRow ? [giftRow] : [])] : [];

  return (
    <div style={{ minHeight: "100vh", background: "#F4F6F8", padding: "32px 16px" }} data-public-fees>
      <div style={{ maxWidth: 820, margin: "0 auto" }}>
        <div style={{ marginBottom: 16 }}>
          <Link to="/pricing" style={{ fontSize: 13, color: "#1A7DB5", textDecoration: "none" }}>&larr; Back to pricing</Link>
        </div>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: INK, margin: "0 0 6px" }}>Payment fees</h1>
        <p style={{ fontSize: 14, color: MUTED, margin: "0 0 20px", lineHeight: 1.5 }}>
          What each card payment you collect costs, plan by plan, card processing included. No caps. Plan prices are
          on the pricing page.
        </p>

        {failed && (
          <div role="alert" style={{ padding: 12, background: "#FEF2F2", color: "#991B1B", borderRadius: 8, fontSize: 13 }}>
            We couldn&apos;t load the fees just now. Try again in a minute.
          </div>
        )}
        {!body && !failed && <div style={{ fontSize: 13, color: MUTED }}>Loading…</div>}

        {body && (
          <>
            <div data-payments-fee-terms style={{ background: "#fff", borderLeft: "4px solid #FEC82C", borderRadius: 8, padding: "12px 16px", marginBottom: 16, fontSize: 14, color: INK }}>
              {body.payments_terms}
            </div>
            <div style={{ background: "#fff", borderRadius: 8, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: MUTED, borderBottom: "1px solid #E5E7EB" }}>
                    <th style={{ padding: "10px 12px" }}>Plan</th>
                    <th style={{ padding: "10px 12px" }}>Per card payment, in all</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.tier} data-fee-row={r.tier} style={{ borderBottom: "1px solid #F1F5F9", verticalAlign: "top" }}>
                      <td style={{ padding: "12px", fontWeight: 600, color: INK }}>{tierDisplayName("oliver", r.tier) || r.tier}</td>
                      <td style={{ padding: "12px", color: INK, fontWeight: 600 }} data-fee-all-in>{r.allIn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* The Shop and the donate button on your website, ARION Pro and up (22 Oct 2026):
                the total per sale or gift (one total since 20 Nov 2026). */}
            {shopRows.length > 0 && (
              <section data-shop-fees style={{ marginTop: 28 }}>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: INK, margin: "0 0 6px" }}>Shop and donations on your website</h2>
                <p style={{ fontSize: 14, color: MUTED, margin: "0 0 12px", lineHeight: 1.5 }}>
                  Part of ARION Pro and up. What each sale costs at each plan and what each gift costs on every plan,
                  card processing included.
                </p>
                <div style={{ background: "#fff", borderRadius: 8, overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                    <thead>
                      <tr style={{ textAlign: "left", color: MUTED, borderBottom: "1px solid #E5E7EB" }}>
                        <th style={{ padding: "10px 12px" }}>Plan</th>
                        <th style={{ padding: "10px 12px" }}>Per sale or gift, in all</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shopRows.map((r) => (
                        <tr key={r.plan} data-shop-fee-row={r.plan} style={{ borderBottom: "1px solid #F1F5F9", verticalAlign: "top" }}>
                          <td style={{ padding: "12px", fontWeight: 600, color: INK }}>{r.label}</td>
                          <td style={{ padding: "12px", color: INK }} data-shop-fee-total>{r.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default PublicFeesPage;
