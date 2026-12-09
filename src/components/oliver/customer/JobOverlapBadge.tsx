// JobOverlapBadge: a job the owner booked on top of another says so on its own screen (Codex money-loop r6, 9 Dec 2026,
// schedule-a-job: the job was created overlapping and nothing on the job showed it). It reads the job's day from the same
// /schedule/slots answer the Schedule dialog uses (the day's jobs, each with its id) and names the job it overlaps.
import { useEffect, useState } from "react";
import { daySlotsPath, type DayAvailability } from "../../../lib/oliver/dayAvailability";
import { overlapsByJob, overlapNote } from "../../../lib/oliver/jobOverlaps";

export function JobOverlapBadge({ jobId, start, end, status, get }: {
  jobId: string; start?: string | null; end?: string | null; status?: string | null;
  get: <T>(path: string) => Promise<T>;
}) {
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    setNote(null);
    if (!start || String(status || "").toLowerCase() === "cancelled") return;
    let live = true;
    const day = new Date(start);
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    void get<DayAvailability>(daySlotsPath(key, 60)).then((r) => {
      if (!live) return;
      const bk = (r.bookings || []) as Array<{ id?: string | null; startUtc: string; endUtc: string; label: string; overlapChosen?: boolean }>;
      const jobs = bk.map((b, i) => ({ id: b.id || `anon-${i}`, kind: "job", start: b.startUtc, end: b.endUtc, title: b.label }));
      // "(you chose this)" only when THIS job was booked with Book it anyway (stored on the job).
      setNote(overlapNote(overlapsByJob(jobs).get(jobId), bk.find((b) => b.id === jobId)?.overlapChosen));
    }).catch(() => undefined);
    return () => { live = false; };
  }, [jobId, start, end, status, get]);
  if (!note) return null;
  return <span data-job-overlap style={{ fontSize: 11, fontWeight: 700, color: "#92400E", background: "#FEF3C7", borderRadius: 6, padding: "2px 8px" }}>{note}</span>;
}
