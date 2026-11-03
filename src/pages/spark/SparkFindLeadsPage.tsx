// SparkFindLeadsPage — CRM & Marketing > Leads > Find leads (Sales & Leads
// menu, approved 2 Nov 2026, SCOPE_SALES_LEADS_MENU_BUILD piece 1).
//
// One page for the two lead-search pages that had no menu row: New B2B Lead
// Search (the New search tab) and Search Profiles (the Search profiles tab,
// ?tab=profiles; its old address lands here). Both are the existing pages,
// drawn embedded, so nothing about running a search changed. The leads land in
// the Lead Inbox above it in the menu.
//
// Who may search is LUMEN's answer (GET /api/v1/leadgen/access, useLeadgenAccess):
// with no SPARK Leads package the page is the plan card (what it does, the
// lowest package's monthly price, See plans); a business still waiting for its
// searches to be switched on reads the server's own sentence. The menu row's
// lock is the catalog's (spark_leadgen_new, the Leads package), and PlanWall
// puts the same card over the page when that says no.
import { useEffect, useState } from "react";
import { SparkPageShell } from "../../components/spark/SparkPageShell";
import { LeadsPlanCard } from "../../components/spark/sales/SalesPlanCard";
import { useLeadgenAccess } from "../../hooks/useLeadgenAccess";
import { SparkLeadGenNewPage } from "./SparkLeadGenNewPage";
import { SparkSearchProfilesPage } from "./SparkSearchProfilesPage";
import { FIND_LEADS_WORDS as W } from "../../lib/salesPlans";

type Tab = "search" | "profiles";

function tabFromUrl(): Tab {
  if (typeof window === "undefined") return "search";
  return new URLSearchParams(window.location.search).get("tab") === "profiles" ? "profiles" : "search";
}

export function SparkFindLeadsPage() {
  const access = useLeadgenAccess();
  const [tab, setTab] = useState<Tab>(tabFromUrl);

  // Keep ?tab= in step so Back and a saved link open the same tab.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (tab === "profiles") url.searchParams.set("tab", "profiles");
    else url.searchParams.delete("tab");
    window.history.replaceState({}, "", url.toString());
  }, [tab]);

  const allowed = access.allowed === true;

  return (
    <SparkPageShell
      title={W.title}
      subtitle={W.subtitle}
      filters={allowed ? (
        <div className="flex flex-wrap items-center gap-1.5" role="tablist">
          <button role="tab" aria-selected={tab === "search"} onClick={() => setTab("search")} className={`spark-pill ${tab === "search" ? "spark-pill-active" : ""}`} data-find-leads-tab="search">{W.newSearch}</button>
          <button role="tab" aria-selected={tab === "profiles"} onClick={() => setTab("profiles")} className={`spark-pill ${tab === "profiles" ? "spark-pill-active" : ""}`} data-find-leads-tab="profiles">{W.profiles}</button>
        </div>
      ) : undefined}
    >
      {access.allowed === null ? (
        <p className="text-sm text-slate-500" data-find-leads-checking>{W.checking}</p>
      ) : !allowed ? (
        access.reason === "package_required"
          ? <LeadsPlanCard message={access.message} />
          : <div className="spark-mini-card max-w-xl text-sm text-slate-700" data-find-leads-refused>{access.message || W.planBody}</div>
      ) : tab === "profiles" ? (
        <SparkSearchProfilesPage embedded />
      ) : (
        <SparkLeadGenNewPage embedded />
      )}
    </SparkPageShell>
  );
}

export default SparkFindLeadsPage;
