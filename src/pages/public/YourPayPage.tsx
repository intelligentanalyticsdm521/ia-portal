// YourPayPage - the employee's own pay page (/p/your-pay and /p/your-pay/:token), a SHELL.
//
// Mockup walks/MOCKUP_STELLA_PAYROLL_CHECK_2026-12-07.html screen 16, decision 5 (approved by Brandon 7 Dec 2026):
// each payday the employee gets a text and email ("<business>: your pay stub for Fri 9 Apr is ready. See your
// pay") to a one-page "Your pay" with pay stubs, tax forms (W-2 in January) and "Change bank or W-4", behind a
// one-time code to their phone or email. The stubs, forms and profile are Check's components (Employee Paystubs,
// Employee Tax Documents, Employee Profile), so this page is the frame around them; it opens for real once STELLA
// Payroll is connected to Check and the payday message is sent (oliver-api lib/payrollNotify.js paydayMessage).
// No account, no sign-in: the link and the one-time code are the person's way in. Nothing personal is shown here.
import { useParams } from "react-router-dom";
import { STELLA_RASPBERRY, STELLA_PETAL, STELLA_TINT, STELLA_INK } from "../stella/stellaTheme";

const card: React.CSSProperties = { border: `1px solid ${STELLA_PETAL}`, borderRadius: 12, background: "#fff", padding: "14px 16px" };
const frame: React.CSSProperties = { border: `1px dashed ${STELLA_RASPBERRY}`, borderRadius: 10, background: STELLA_TINT, padding: "10px 12px", fontSize: 12, color: STELLA_INK };
const tag: React.CSSProperties = { display: "inline-block", fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999, background: STELLA_PETAL, color: STELLA_INK, marginBottom: 6 };

export const YOUR_PAY_WORDS = {
  title: "Your pay",
  notOpen: "Your pay opens from the link in your payday text or email. You prove it is you with a one-time code sent to your phone or email.",
  waiting: "This link opens once your employer's STELLA Payroll is connected. Nothing about you is shown here until then.",
  stubs: "Pay stubs",
  stubsNote: "Each payday's stub: take-home, gross and the pay period, with a PDF.",
  forms: "Tax forms",
  formsNote: "Your W-2 shows here by 31 January each year.",
  change: "Change bank or W-4",
  footer: "Payroll services provided by Check",
} as const;

export function YourPayPage() {
  const { token } = useParams();
  return (
    <div style={{ minHeight: "100vh", background: "#FFF8FB", padding: "24px 16px", boxSizing: "border-box", fontFamily: "Inter, system-ui, sans-serif" }} data-your-pay>
      <div style={{ maxWidth: 480, margin: "0 auto", display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".06em", color: STELLA_RASPBERRY, textTransform: "uppercase" }}>STELLA Payroll</div>
          <h1 style={{ margin: "2px 0 0", fontSize: 22, color: "#0B1C24" }}>{YOUR_PAY_WORDS.title}</h1>
        </div>
        <div style={{ ...card, fontSize: 13, color: "#334155" }} role="status">{token ? YOUR_PAY_WORDS.waiting : YOUR_PAY_WORDS.notOpen}</div>
        <div style={card}>
          <span style={tag}>Check Component · Employee Paystubs</span>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{YOUR_PAY_WORDS.stubs}</div>
          <div style={frame}>{YOUR_PAY_WORDS.stubsNote}</div>
        </div>
        <div style={card}>
          <span style={tag}>Check Component · Employee Tax Documents</span>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{YOUR_PAY_WORDS.forms}</div>
          <div style={frame}>{YOUR_PAY_WORDS.formsNote}</div>
        </div>
        <button type="button" disabled style={{ fontSize: 13, fontWeight: 600, padding: "10px 14px", borderRadius: 8, border: `1px solid ${STELLA_RASPBERRY}`, background: "#fff", color: STELLA_RASPBERRY, opacity: 0.6, cursor: "not-allowed" }}>{YOUR_PAY_WORDS.change}</button>
        <div style={{ fontSize: 11, color: "#5A7A8A", textAlign: "center" }}>{YOUR_PAY_WORDS.footer}</div>
      </div>
    </div>
  );
}

export default YourPayPage;
