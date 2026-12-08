import React from 'react';
import { Link } from 'react-router-dom';
import { InfoCard } from '../../components/Ui';

// D-PBP-S5-BIZPROFILE-CONNECT (29 Nov 2026): Reviews, Performance and Services said "Connect your Google Business
// Profile in Settings → Connected Accounts" (that page is under the Account menu, not Settings) while Overview has
// the Connect Google button and Ask IDA named Overview. ONE path everywhere: Digital Presence → Google Business Profile →
// Overview, Connect Google (help/howto/google-business-profile.ts, lib/googleBusinessConnect.ts). Reconnect stays
// on Connected Accounts, where the card's Reconnect is, with its real menu path.
export const GBP_CONNECT_PATH_WORDS = 'Google Business Profile → Overview';
export const GBP_OVERVIEW_ROUTE = '/app/services/arion_business_overview';
export type GbpSurface = 'insights' | 'reviews' | 'overview' | 'services';

// GBP Connect August batch (2026-07-22) — ONE explainer for every GBP
// failure mode, shared by Overview / Insights / Reviews.
//
// Why: BusinessInsights and BusinessReviews collapsed EVERY backend error
// (quota pending, API disabled, auth expired, no location selected) into a
// generic "Not Connected" card — while BusinessOverview already
// differentiated. A tenant whose real problem was "you haven't picked your
// listing yet" (RII's documented live state) or "Google quota pending" was
// told they weren't connected, which is false and unactionable. The backend
// returns several of these codes WITH connected:true (routes/arion.js
// insights/reviews branches), so pages must switch on the error code, not
// just the connected flag.
export function gbpErrorTitle(err: string | null | undefined): string {
  if (err === 'gbp_quota_exceeded' || err === 'gbp_api_disabled') {
    return 'Google Business Profile: waiting on Google';
  }
  if (err === 'gbp_auth_expired') return 'Google Business Profile: Reconnect Needed';
  if (err === 'gbp_location_not_selected') return 'Google Business Profile: Choose Your Listing';
  if (err === 'location_not_found') return 'Google Business Profile: No Listing Found';
  return 'Google Business Profile: Not Connected';
}

export function gbpErrorBody(err: string | null | undefined, surface: GbpSurface): string {
  switch (err) {
    case 'gbp_quota_exceeded':
    case 'gbp_api_disabled':
      // D-GBP-QUOTA-CARD-TELLS-CUSTOMER-CLOUD-CONSOLE (16 Nov 2026): this is the
      // platform's own Google access, nothing the business can change.
      return "Google isn't letting us read Business Profiles just now, so your listing can't show here yet. Nothing is wrong with your listing and there's nothing for you to do: it shows here as soon as Google lets us read it again.";
    case 'gbp_auth_expired':
      return 'Google needs you to sign in again. Open Account menu (top right) → Business settings → Connected Accounts and press Reconnect on the Google Business Profile card.';
    case 'gbp_location_not_selected':
      return `Google is connected, but no business listing has been picked for this website yet. Pick yours on ${GBP_CONNECT_PATH_WORDS}, under Choose your business listing.`;
    case 'location_not_found':
      return 'No Google Business Profile location was found for this Google account.';
    default:
      return surface === 'insights'
        ? `Connect your Google Business Profile on ${GBP_CONNECT_PATH_WORDS} (press Connect Google) to see your calls, direction requests and views here.`
        : surface === 'reviews'
          ? `Connect your Google Business Profile on ${GBP_CONNECT_PATH_WORDS} (press Connect Google) to see and answer your Google reviews here.`
          : surface === 'services'
            ? `Connect your Google Business Profile on ${GBP_CONNECT_PATH_WORDS} (press Connect Google) to see and change the services your Google listing shows.`
            : 'Connect your Google Business Profile with Connect Google below to see your reviews, calls and views, and to manage your listing.';
  }
}

/** The card offers Open Google Business Profile Overview when the fix is there and the card is not on Overview already. PURE. */
export function gbpOffersOverview(err: string | null | undefined, surface: GbpSurface): boolean {
  if (surface === 'overview') return false;
  return !err || err === 'gbp_location_not_selected' || !['gbp_quota_exceeded', 'gbp_api_disabled', 'gbp_auth_expired', 'location_not_found'].includes(err);
}

export function GbpStatusCard({ error, surface }: { error: string | null | undefined; surface: GbpSurface }) {
  return (
    <InfoCard title={gbpErrorTitle(error)}>
      <p style={{ margin: 0 }}>{gbpErrorBody(error, surface)}</p>
      {gbpOffersOverview(error, surface) && (
        <Link to={GBP_OVERVIEW_ROUTE} className="abtn abtn-sky" data-testid="gbp-open-overview" style={{ display: 'inline-block', marginTop: 10, textDecoration: 'none' }}>
          Open Google Business Profile Overview
        </Link>
      )}
    </InfoCard>
  );
}

// A just-created listing IS connected — Google simply reports nothing
// (no performance, reviews, or posts) until verification completes.
// Telling the user "Not Connected" minutes after a successful create was
// false and alarming (walkthrough catch 2026-07-22).
export function GbpPendingVerificationCard({ what }: { what: string }) {
  return (
    <InfoCard title="Google is verifying your business">
      <p style={{ margin: 0 }}>
        Your account is connected and your listing has been created. Google is
        now verifying and activating your business: this usually completes
        within 24 hours of finishing the verification step on the Overview tab
        (postcard verification can take up to two weeks). Your {what} will
        appear here automatically once Google activates the listing: please
        check back later.
      </p>
    </InfoCard>
  );
}
