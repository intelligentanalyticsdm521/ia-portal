/**
 * components/proposalFlow/ProposalFlow.tsx — one door for the whole flow
 * (proposal flow, approved 17 Nov 2026).
 *
 * Create a proposal (OLIVER > Quotes & Proposals) and + New proposal (a
 * customer's card) both open THIS: the start box (customer > template >
 * locations), then the review screen on the filled draft ("Preview as
 * <customer>"). Document Studio is opened only for the three one-off doors:
 * "No customer yet: make or edit a template", "Start blank", and More > Open
 * in Document Studio.
 */
import { useMemo, useState } from "react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { ProposalStudio } from "../../builder/proposal/ProposalStudio";
import { ProposalStart } from "./ProposalStart";
import { ProposalReview } from "./ProposalReview";

export interface ProposalFlowProps {
  /** Opened from a customer's card: the customer step is already answered. */
  customerId?: string | null;
  /** Open straight on the review screen of a draft made by the flow. */
  reviewProposalId?: string | null;
  /** The flow is over. `message` is what the list should say; absent = nothing was made. */
  onClose: (message?: string) => void;
}

type Stage =
  | { at: "start" }
  | { at: "review"; proposalId: string }
  | { at: "studio"; proposalId?: string | null; customerId?: string | null };

export function ProposalFlow({ customerId = null, reviewProposalId = null, onClose }: ProposalFlowProps) {
  const { get, post, patch, put } = useOliverApi();
  const api = useMemo(() => ({ get, post, patch, put }), [get, post, patch, put]);
  const [stage, setStage] = useState<Stage>(reviewProposalId ? { at: "review", proposalId: reviewProposalId } : { at: "start" });
  /** A draft exists once the fill has run: leaving afterwards tells the list. */
  const [made, setMade] = useState<string | null>(null);

  if (stage.at === "studio") {
    return (
      <ProposalStudio
        api={api}
        proposalId={stage.proposalId ?? null}
        startContactId={stage.customerId ?? null}
        onClose={() => onClose(made || undefined)}
        onSaved={(msg) => onClose(msg)}
      />
    );
  }
  if (stage.at === "review") {
    return (
      <ProposalReview
        proposalId={stage.proposalId}
        onClose={(msg) => onClose(msg || made || undefined)}
        onOpenStudio={(id) => setStage({ at: "studio", proposalId: id })}
      />
    );
  }
  return (
    <ProposalStart
      api={api}
      customerId={customerId}
      onClose={() => onClose()}
      onFilled={(id, msg) => { setMade(msg); setStage({ at: "review", proposalId: id }); }}
      onStudio={(o) => setStage({ at: "studio", customerId: o.customerId ?? null })}
    />
  );
}

export default ProposalFlow;
