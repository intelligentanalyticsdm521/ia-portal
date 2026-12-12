// YourPayPage - the old public "Your pay" address (/p/your-pay and /p/your-pay/:token), now a REDIRECT.
//
// Decision D5 (Brandon, 7 Dec 2026): "The separate public 'Your pay' page built today (/p/your-pay/:token) folds into
// the crew portal (one home; Gate D parity before it is retired)." A person's pay now lives in the crew app's Pay tab
// (oliver-employee-portal src/pages/PayPage.tsx), behind the person's own crew app sign-in, so there is no one-time code.
// Every feature of the old page and where it is now: src/lib/yourPayParity.ts (test/your-pay-folded-parity.test.mjs).
//
// The crew app needs the business in its address (crew.ia-dm.com/<business>/pay). No link to this old address was ever
// sent (the payday message was a hook only), so it carries no business: with ?b=<business> it goes straight to that
// business's Pay tab; without it the page says how to get there (the crew app link the business sent).
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { STELLA_RASPBERRY } from "../stella/stellaTheme";
import { crewPayUrl, crewAppRoot, YOUR_PAY_MOVED_WORDS } from "../../lib/yourPayParity";

export function YourPayPage() {
  const [params] = useSearchParams();
  const to = crewPayUrl(params.get("b"));
  useEffect(() => { if (to) window.location.replace(to); }, [to]);
  return (
    <div style={{ minHeight: "100vh", background: "#FFF8FB", padding: "24px 16px", boxSizing: "border-box", fontFamily: "Inter, system-ui, sans-serif" }} data-your-pay-moved>
      <div style={{ maxWidth: 480, margin: "0 auto", display: "flex", flexDirection: "column", gap: 12, fontSize: 14, color: "#334155" }}>
        <h1 style={{ margin: 0, fontSize: 22, color: "#0B1C24" }}>{YOUR_PAY_MOVED_WORDS.title}</h1>
        <p style={{ margin: 0 }}>{YOUR_PAY_MOVED_WORDS.body}</p>
        {to
          ? <a href={to} style={{ alignSelf: "flex-start", fontWeight: 600, color: STELLA_RASPBERRY }}>{YOUR_PAY_MOVED_WORDS.button}</a>
          : <p style={{ margin: 0 }}>{YOUR_PAY_MOVED_WORDS.noBusiness} <a href={crewAppRoot()} style={{ color: STELLA_RASPBERRY, fontWeight: 600 }}>{crewAppRoot().replace(/^https?:\/\//, "")}</a></p>}
      </div>
    </div>
  );
}

export default YourPayPage;
