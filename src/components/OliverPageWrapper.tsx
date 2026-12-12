/**
 * OliverPageWrapper — wraps OLIVER pages in the .arion-page CSS scope so
 * they pick up the shared design system (cards, tables, badges, modals,
 * tabs). Visually consistent with ARION + SPARK.
 *
 * Catches TierGateError from useOliverApi and shows the upgrade overlay.
 */
import { type ReactNode } from "react";
import { isTierGateError, type TierGateError } from "../hooks/useOliverApi";
import { OliverUpgradeGate } from "./OliverUpgradeGate";
// BASE-8 (28 Nov 2026): the one loading and the one error state, shared with
// STELLA and SPARK ("Still loading…" + Reload after 8 seconds; the red box with
// what failed and "Reload page").
import { PageLoading, PageError } from "./oliver/ui/PageState";

interface OliverPageWrapperProps {
  title: string;
  subtitle?: string;
  error: unknown;
  loading: boolean;
  children: ReactNode;
}

export function OliverPageWrapper({ title, subtitle, error, loading, children }: OliverPageWrapperProps) {
  if (isTierGateError(error)) {
    return (
      <div className="arion-page">
        <div className="card">
          <div className="card-hdr">
            <div>
              <div className="card-ttl">{title}</div>
              {subtitle && <div className="card-sub">{subtitle}</div>}
            </div>
          </div>
          <OliverUpgradeGate
            needs={(error as TierGateError).needs}
            tierRequired={(error as TierGateError).tierRequired}
            currentTier={(error as TierGateError).currentTier}
            featureName={title}
          />
        </div>
      </div>
    );
  }

  if (error && !loading) {
    return (
      <div className="arion-page">
        <PageError error={error} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="arion-page">
        <PageLoading />
      </div>
    );
  }

  return <div className="arion-page">{children}</div>;
}
