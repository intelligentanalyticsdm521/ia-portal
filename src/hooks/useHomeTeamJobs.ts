// hooks/useHomeTeamJobs.ts - the team's roles for Home (Overview's Team briefing and IDA is doing for you, Work >
// Scheduled), from platform-api GET /me/team/jobs through useTeamApi. Rewritten by Claude 12 Dec 2026.
// jobs: null while loading (and after a failure, when error says why).
import { useEffect, useState } from "react";
import { apiErrorMessage } from "../lib/apiErrorMessage";
import type { JobView } from "../lib/team";
import { useTeamApi } from "./useTeam";

export function useHomeTeamJobs(): { jobs: JobView[] | null; error: string | null } {
  const { ready, jobs: readJobs } = useTeamApi();
  const [state, setState] = useState<{ jobs: JobView[] | null; error: string | null }>({ jobs: null, error: null });

  useEffect(() => {
    if (!ready) return;
    let live = true;
    setState({ jobs: null, error: null });
    readJobs().then(
      (body) => { if (live) setState({ jobs: body.jobs, error: null }); },
      (err) => { if (live) setState({ jobs: null, error: apiErrorMessage(err) }); },
    );
    return () => { live = false; };
  }, [ready, readJobs]);

  return state;
}
