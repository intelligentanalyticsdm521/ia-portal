// ClientConsultingLayoutV2 - the gate and frame of the client's Consulting
// (approved client mockup, 17 Nov 2026; scope C1, 15 rows). The gate is
// unchanged: GET /consulting/nav-visibility unlocks the pages (Build Your
// Brand, an open project, a recent project or delivered files), a failed call
// unlocks everything with no booking card, and nothing unlocked shows the full
// "Book a discovery call" page. What changed: a locked page goes to Home (not
// Deliverables), locked rows leave the menu, and the menu carries the numbers.
import { useCallback, useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useOliverApi } from "../../../hooks/useOliverApi";
import { IA_CONSULTING_BOOKING_URL } from "../../../config/brand";
import { BookDiscoveryCard, BookDiscoveryFull } from "./ClientBits";
import { publishClientNav } from "./clientConsultingNav";
import { lockedRedirect, type ClientHome } from "../../../lib/consultingClient";

interface NavVisibility {
  show_nav: boolean;
  unlock_service_requests: boolean;
  unlock_projects: boolean;
  unlock_deliverables: boolean;
  show_book_cta: boolean;
  book_cta_url: string;
}

const OPEN_GATE: NavVisibility = {
  show_nav: true, unlock_service_requests: true, unlock_projects: true, unlock_deliverables: true,
  show_book_cta: false, book_cta_url: IA_CONSULTING_BOOKING_URL,
};

export function ClientConsultingLayoutV2() {
  const { get, ready } = useOliverApi();
  const location = useLocation();
  const [vis, setVis] = useState<NavVisibility | null>(null);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      try {
        const d = await get<NavVisibility>("/consulting/nav-visibility");
        if (!cancelled) setVis({ ...OPEN_GATE, ...d });
      } catch {
        // Fail safe (scope C1.7): a gate hiccup never locks a paying client out.
        if (!cancelled) setVis(OPEN_GATE);
      }
    })();
    return () => { cancelled = true; };
  }, [get, ready]);

  const refreshCounts = useCallback(async () => {
    try {
      const h = await get<ClientHome>("/consulting/client-home");
      publishClientNav({ counts: { home: h?.counts?.needs_you, requests: h?.counts?.requests_active, projects: h?.counts?.projects_active } });
    } catch { /* the menu shows no numbers */ }
  }, [get]);

  useEffect(() => {
    if (!vis) return;
    publishClientNav({ unlock: { requests: vis.unlock_service_requests, projects: vis.unlock_projects, files: vis.unlock_deliverables } });
    void refreshCounts();
  }, [vis, refreshCounts]);

  if (!vis) {
    return (
      <div className="arion-page"><div className="flex max-w-7xl items-center justify-center py-16" data-parity="C1.1"><Loader2 className="h-6 w-6 animate-spin text-slate-400" /></div></div>
    );
  }
  if (!vis.show_nav) return <BookDiscoveryFull bookUrl={vis.book_cta_url} />;

  const to = lockedRedirect(location.pathname, vis);
  if (to) return <Navigate to={to} replace />;

  const path = location.pathname;
  // Home has its own card; an empty Projects page shows its own (scope C1.9, C8.5).
  const showCompact = vis.show_book_cta && !path.startsWith("/app/consulting/home") && !path.startsWith("/app/consulting/projects");

  return (
    <div className="arion-page">
      <div className="max-w-7xl space-y-4" data-parity="C1.2 C1.4 C1.5 C1.6 C1.7 C1.8">
        <Outlet context={{ bookUrl: vis.book_cta_url, refreshCounts }} />
        {showCompact && <div data-parity="C6.19"><BookDiscoveryCard bookUrl={vis.book_cta_url} variant="compact" /></div>}
      </div>
    </div>
  );
}

export default ClientConsultingLayoutV2;
