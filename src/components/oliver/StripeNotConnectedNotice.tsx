// The sentence OLIVER answers when a business with no Stripe account of its own tries to take a
// card payment (lib/stripeNotConnected.ts), with the way to fix it: a link to Settings > Connected
// Accounts, where "Connect Stripe" is. D-OLIVER-STRIPE-PLATFORM-FALLBACK (11 Dec 2026).
import { STRIPE_CONNECT_PATH, STRIPE_NOT_CONNECTED_SENTENCE } from "../../lib/stripeNotConnected";

export function StripeNotConnectedNotice({
  message = STRIPE_NOT_CONNECTED_SENTENCE,
  settingsPath = STRIPE_CONNECT_PATH,
  compact = false,
}: { message?: string; settingsPath?: string; compact?: boolean }) {
  return (
    <div
      role="alert"
      data-testid="stripe-not-connected"
      style={{
        background: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B",
        borderRadius: 6, padding: compact ? "4px 8px" : "8px 12px", fontSize: compact ? 11 : 13, lineHeight: 1.45,
      }}
    >
      {message}{" "}
      <a href={settingsPath} style={{ color: "#991B1B", fontWeight: 600, textDecoration: "underline" }}>
        Open Connected Accounts
      </a>
    </div>
  );
}
