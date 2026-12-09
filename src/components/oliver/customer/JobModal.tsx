// JobModal: the window a JOB CARD opens (Codex r6, 9 Dec 2026, find-open-days-and-schedule). Until now a card on the Job Board,
// the Schedule, the Calendar or the Dashboard opened the CUSTOMER's window with the job inside it, so the title said the customer,
// the tabs were the customer's, and an undated job had to be found in a list of 25. This window is the JOB: its number and title on
// top, the job's own panel (an undated job leads with "Schedule it", which opens the week with each day's open times), and the
// customer as a separate link that opens the customer window.
import { useEffect, useState } from "react";
import { DetailDrawer } from "../ui";
import { JobDetailPanel } from "./JobDetailPanel";
import { CustomerModal } from "./CustomerModal";

type Api = {
  get: <T>(p: string) => Promise<T>;
  post: <T>(p: string, b?: unknown) => Promise<T>;
  patch: <T>(p: string, b: unknown) => Promise<T>;
  del: <T>(p: string) => Promise<T>;
};

interface JobHead { jobNumber?: string; job_number?: string; title?: string; customerName?: string; contactId?: string }

export function JobModal({ jobId, api, onClose, onChanged }: { jobId: string; api: Api; onClose: () => void; onChanged?: () => void }) {
  const [head, setHead] = useState<JobHead | null>(null);
  const [customerOpen, setCustomerOpen] = useState(false);
  useEffect(() => {
    let live = true;
    api.get<JobHead & { data?: JobHead }>(`/jobs/${jobId}`)
      .then((r) => { if (live) setHead((r?.data ?? r) as JobHead); })
      .catch(() => { if (live) setHead({}); });
    return () => { live = false; };
  }, [jobId, api]);
  const number = head?.jobNumber || head?.job_number;
  const title = head ? `${number ? `${number} · ` : ""}${head.title || "Job"}` : "Loading job…";
  return (
    <>
      <DetailDrawer open onClose={onClose} title={title} subtitle={head?.customerName ? `For ${head.customerName}` : ""} size="fixed" width="xl">
        <div data-job-window>
          <JobDetailPanel
            jobId={jobId}
            api={api}
            onChanged={() => onChanged?.()}
            onOpenCustomer={head?.contactId ? () => setCustomerOpen(true) : undefined}
          />
        </div>
      </DetailDrawer>
      {customerOpen && head?.contactId && (
        <CustomerModal customerId={head.contactId} onClose={() => setCustomerOpen(false)} onChanged={onChanged} api={api} />
      )}
    </>
  );
}
