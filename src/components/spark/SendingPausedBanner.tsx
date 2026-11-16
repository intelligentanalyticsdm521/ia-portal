// SendingPausedBanner - the paused banner under the header of every SPARK page
// (MOCKUP_EMAIL_SENDING_LIMITS_2026-11-10 screen 2, item 5.6; built 16 Nov 2026).
//
// Shown only while the send guard really holds this business's marketing: paused AND
// enforced (its email is on Amazon). On ACS a pause is only observed, nothing is held, so
// nothing is said. Mounted once by SparkPageShell, so no page opts in. "What to clean"
// opens Deliverability, where the Sending limits card and the suppressed addresses are.
import { Link } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import { useSendingHealth } from "../../hooks/useSendingHealth";
import { isPaused, pausedWords } from "../../lib/emailSending";

export const WHAT_TO_CLEAN = "/app/services/spark_deliverability";

export function SendingPausedBanner() {
  const { health } = useSendingHealth();
  if (!isPaused(health)) return null;
  return (
    <div role="alert" data-testid="sending-paused-banner" data-tour="sending-paused-banner"
      className="mx-4 mt-3 flex flex-wrap items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
      <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{pausedWords(health)}</span>
      <Link to={WHAT_TO_CLEAN} className="whitespace-nowrap text-sm font-semibold text-rose-800 underline">What to clean</Link>
    </div>
  );
}

export default SendingPausedBanner;
