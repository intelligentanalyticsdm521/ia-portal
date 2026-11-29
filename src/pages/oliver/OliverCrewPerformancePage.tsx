import { useCallback, useEffect, useMemo, useState } from "react";
import { useOliverApi } from "../../hooks/useOliverApi";
import { OliverPageWrapper } from "../../components/OliverPageWrapper";
import { ReportBar } from '../../components/insights/ReportBar';
import { useProductInsightsPayload } from '../../hooks/useProductInsightsPayload';
import { useOliverLocations } from "../../hooks/useOliverLocations";
import { ByLocationToggle, LocationBreakdownCard } from "../../components/oliver/LocationBreakdown";
import { withLocation, withQuery, extractLocationRows, type LocationBreakdownRow } from "../../lib/oliverLocations";
import {
  PageHeader, FilterBar, DataTable, EmptyState,
  TimeRangeSelector, rangeForPreset,
  type Column, type TimeRange,
} from "../../components/oliver/ui";

interface CrewStat {
  worker_id: string;
  first_name: string;
  last_name: string;
  type: string;
  total_assignments: number;
  completed_jobs: number;
  revenue_generated: number;
  paid_invoice_count: number;
  avg_job_value: number;
  hourly_rate: number;
  labor_hours: number;
  labor_cost: number;
  profit: number;
}

function fmtMoneyShort(n?: number | null) {
  return `$${Number(n ?? 0).toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

const FILTER_PILLS = [
  { key: "", label: "All" },
  { key: "type:employee", label: "Employees" },
  { key: "type:contractor", label: "Contractors" },
];

function rangeToQuery(r: TimeRange): string {
  const params = new URLSearchParams();
  if (r.fromISO) params.set("from", r.fromISO);
  if (r.toISO) params.set("to", r.toISO);
  const s = params.toString();
  return s ? `?${s}` : "";
}

export function OliverCrewPerformancePage() {
  // Reports covering THIS function (Brandon 2026-08-14). Above any early
  // return — a hook below one runs on some renders only.
  const insightsPayload = useProductInsightsPayload('oliver').payload;

  const { get, ready } = useOliverApi();
  const loc = useOliverLocations();
  const [byLocation, setByLocation] = useState(false);
  const [locationRows, setLocationRows] = useState<LocationBreakdownRow[]>([]);
  const [range, setRange] = useState<TimeRange>(() => rangeForPreset("last_30_days"));
  const [crew, setCrew] = useState<CrewStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");

  const reload = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const data = await get<CrewStat[]>(withLocation(`/reports/crew${rangeToQuery(range)}`, loc.selectedLocationId));
      setCrew(data || []);
    } catch (err) { setError(err); }
    finally { setLoading(false); }
  }, [get, range, loc.selectedLocationId]);

  useEffect(() => { if (ready) reload(); }, [ready, reload]);

  // "By location" — one extra call, only when the toggle is on (multi only).
  useEffect(() => {
    if (!ready || !byLocation || !loc.multi) { setLocationRows([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const r = await get<unknown>(withQuery(`/reports/crew${rangeToQuery(range)}`, { group_by: "location" }));
        if (!cancelled) setLocationRows(extractLocationRows(r));
      } catch { if (!cancelled) setLocationRows([]); }
    })();
    return () => { cancelled = true; };
  }, [get, ready, byLocation, loc.multi, range]);

  const filtered = useMemo(() => {
    let list = crew;
    if (filter.startsWith("type:")) {
      const t = filter.split(":")[1];
      list = list.filter((c) => c.type === t);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c) =>
        `${c.first_name} ${c.last_name}`.toLowerCase().includes(q)
      );
    }
    return list;
  }, [crew, filter, search]);

  const maxAssignments = Math.max(1, ...crew.map((c) => c.total_assignments));
  const totalCompleted = crew.reduce((s, c) => s + c.completed_jobs, 0);
  const totalAssigned = crew.reduce((s, c) => s + c.total_assignments, 0);
  const avgCompletion = totalAssigned ? Math.round((totalCompleted / totalAssigned) * 100) : 0;
  const totalRevenue = crew.reduce((s, c) => s + Number(c.revenue_generated || 0), 0);
  const totalLaborCost = crew.reduce((s, c) => s + Number(c.labor_cost || 0), 0);
  const totalProfit = totalRevenue - totalLaborCost;
  const teamMargin = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;
  const top = [...crew].sort((a, b) => Number(b.revenue_generated || 0) - Number(a.revenue_generated || 0))[0];

  const columns: Column<CrewStat>[] = [
    {
      key: "name",
      header: "Worker",
      sortable: true,
      sortAccessor: (c) => `${c.last_name} ${c.first_name}`.toLowerCase(),
      render: (c) => <strong style={{ color: "#0B1C24" }}>{c.first_name} {c.last_name}</strong>,
    },
    {
      key: "type",
      header: "Type",
      render: (c) => (
        <span style={{
          display: "inline-block", fontSize: 10, fontWeight: 500,
          padding: "2px 8px", borderRadius: 999,
          background: c.type === "employee" ? "#E0E7FF" : "#FEF3C7",
          color: c.type === "employee" ? "#4338CA" : "#B45309",
          textTransform: "uppercase",
        }}>{c.type}</span>
      ),
    },
    {
      key: "assigned",
      // PBP-18 (28 Nov 2026): on a phone card the number keeps its column name.
      phone: "line",
      header: "Assigned",
      align: "right",
      sortable: true,
      sortAccessor: (c) => c.total_assignments,
      render: (c) => <span style={{ fontFamily: "monospace", fontSize: 12 }}>{c.total_assignments}</span>,
    },
    {
      key: "completed",
      // PBP-18 (28 Nov 2026): on a phone card the number keeps its column name.
      phone: "line",
      header: "Completed",
      align: "right",
      sortable: true,
      sortAccessor: (c) => c.completed_jobs,
      render: (c) => <span style={{ fontFamily: "monospace", fontSize: 12, color: "#059669", fontWeight: 600 }}>{c.completed_jobs}</span>,
    },
    {
      key: "revenue",
      // PBP-18 (28 Nov 2026): on a phone card the number keeps its column name.
      phone: "line",
      header: "Revenue",
      align: "right",
      sortable: true,
      sortAccessor: (c) => Number(c.revenue_generated || 0),
      render: (c) => Number(c.revenue_generated || 0) > 0
        ? <span style={{ fontFamily: "monospace", fontSize: 12, color: "#059669", fontWeight: 600 }}>{fmtMoneyShort(c.revenue_generated)}</span>
        : <span style={{ color: "#94A3B8", fontSize: 12 }}>—</span>,
    },
    {
      key: "labor_cost",
      // PBP-18 (28 Nov 2026): on a phone card the number keeps its column name.
      phone: "line",
      header: "Labor cost",
      align: "right",
      sortable: true,
      sortAccessor: (c) => Number(c.labor_cost || 0),
      render: (c) => Number(c.labor_cost || 0) > 0
        ? <span style={{ fontFamily: "monospace", fontSize: 12, color: "#B91C1C" }}>
            {fmtMoneyShort(c.labor_cost)}
            <div style={{ fontSize: 10, color: "#5A7A8A", fontWeight: 400 }}>{Number(c.labor_hours).toFixed(1)}h @ ${Number(c.hourly_rate).toFixed(0)}/hr</div>
          </span>
        : <span style={{ color: "#94A3B8", fontSize: 12 }}>—</span>,
    },
    {
      key: "profit",
      // PBP-18 (28 Nov 2026): on a phone card the number keeps its column name.
      phone: "line",
      header: "Profit",
      align: "right",
      sortable: true,
      sortAccessor: (c) => Number(c.profit || 0),
      render: (c) => {
        const p = Number(c.profit || 0);
        const r = Number(c.revenue_generated || 0);
        if (r === 0) return <span style={{ color: "#94A3B8", fontSize: 12 }}>—</span>;
        const marginPct = r > 0 ? Math.round((p / r) * 100) : 0;
        return (
          <span style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 600, color: p >= 0 ? "#059669" : "#B91C1C" }}>
            {fmtMoneyShort(p)}
            {Number(c.labor_cost || 0) > 0 && (
              <div style={{ fontSize: 10, color: "#5A7A8A", fontWeight: 400 }}>{marginPct}% margin</div>
            )}
          </span>
        );
      },
    },
    {
      key: "avg_job",
      // PBP-18 (28 Nov 2026): on a phone card the number keeps its column name.
      phone: "line",
      header: "Avg job",
      align: "right",
      sortable: true,
      sortAccessor: (c) => Number(c.avg_job_value || 0),
      render: (c) => Number(c.avg_job_value || 0) > 0
        ? <span style={{ fontFamily: "monospace", fontSize: 12, color: "#5A7A8A" }}>{fmtMoneyShort(c.avg_job_value)}</span>
        : <span style={{ color: "#94A3B8", fontSize: 12 }}>—</span>,
    },
    {
      key: "completion",
      header: "Completion rate",
      render: (c) => {
        const pct = c.total_assignments > 0 ? Math.round((c.completed_jobs / c.total_assignments) * 100) : 0;
        const barWidth = (c.total_assignments / maxAssignments) * 100;
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              flex: 1, height: 8, background: "#f1f5f9", borderRadius: 999, overflow: "hidden", position: "relative",
            }}>
              <div style={{
                position: "absolute", inset: 0, width: `${barWidth}%`,
                background: "#CBD5E1", borderRadius: 999,
              }} />
              <div style={{
                position: "absolute", left: 0, top: 0, height: "100%",
                width: `${(c.completed_jobs / maxAssignments) * 100}%`,
                background: "#059669", borderRadius: 999,
              }} />
            </div>
            <span style={{ fontSize: 11, color: "#5A7A8A", width: 36, textAlign: "right" }}>{pct}%</span>
          </div>
        );
      },
    },
  ];

  return (
    <OliverPageWrapper title="Performance" subtitle="Per-worker completion stats" error={error} loading={loading}>
      <ReportBar product="oliver" detail={insightsPayload?.detail} reports={[
        { id: 'oliver_crew_roster', label: 'Crew and costs' },
      ]} />
      <PageHeader
        title="Performance"
        subtitle="See assignment volume and completion rate per team member"
        actions={
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {loc.multi && <ByLocationToggle on={byLocation} onChange={setByLocation} />}
            <TimeRangeSelector value={range} onChange={setRange} />
          </div>
        }
      />

      {loc.multi && byLocation && (
        <LocationBreakdownCard
          title="Team performance by location"
          subtitle="Assignments, completions and profit per location in the selected range"
          rows={locationRows}
          locations={loc.locations}
          metrics={[
            { label: "Assigned", keys: ["total_assignments", "assignments", "assigned"] },
            { label: "Completed", keys: ["completed_jobs", "completed"] },
            { label: "Revenue", keys: ["revenue_generated", "revenue", "total_revenue"], money: true },
            { label: "Labor cost", keys: ["labor_cost", "total_labor_cost"], money: true },
            { label: "Profit", keys: ["profit", "total_profit"], money: true },
          ]}
        />
      )}

      <div className="stat-row">
        <div className="stat-card">
          <div className="stat-lbl">Team revenue</div>
          <div className="stat-val" style={{ color: "#059669" }}>{fmtMoneyShort(totalRevenue)}</div>
          <div className="stat-delta neu">paid invoices in range</div>
        </div>
        <div className="stat-card">
          <div className="stat-lbl">Labor cost</div>
          <div className="stat-val" style={{ color: totalLaborCost > 0 ? "#B91C1C" : undefined }}>{fmtMoneyShort(totalLaborCost)}</div>
          <div className="stat-delta neu">{totalLaborCost > 0 ? "tracked hours × rate" : "set rates + log hours"}</div>
        </div>
        <div className="stat-card">
          <div className="stat-lbl">Profit</div>
          <div className="stat-val" style={{ color: totalProfit >= 0 ? "#059669" : "#B91C1C" }}>{fmtMoneyShort(totalProfit)}</div>
          <div className="stat-delta neu">{totalLaborCost > 0 ? `${teamMargin}% margin` : "revenue − labor"}</div>
        </div>
        <div className="stat-card">
          <div className="stat-lbl">Top by revenue</div>
          <div className="stat-val" style={{ fontSize: 14 }}>{top ? `${top.first_name} ${top.last_name}` : "—"}</div>
          <div className="stat-delta neu">{top ? fmtMoneyShort(top.revenue_generated) : "—"}</div>
        </div>
      </div>

      {!crew.length ? (
        <EmptyState
          title="No performance data yet"
          description="Once jobs are assigned to your team and completed, performance metrics appear here."
        />
      ) : (
        <>
          <FilterBar
            pills={FILTER_PILLS}
            activePill={filter}
            onPillChange={setFilter}
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search by name…"
          />
          <DataTable
            rows={filtered}
            columns={columns}
            rowKey={(c) => c.worker_id}
            initialSort={{ key: "revenue", direction: "desc" }}
            emptyMessage="No workers match these filters."
          />
        </>
      )}
    </OliverPageWrapper>
  );
}
