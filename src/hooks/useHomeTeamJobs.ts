import { useEffect, useState } from "react";
import { apiErrorMessage } from "../lib/apiErrorMessage";
import type { JobView } from "../lib/team";
import { useTeamApi } from "./useTeam";

export function useHomeTeamJobs(): { jobs: JobView[] | null; error: string | null } {
  const team = useTeamApi();
  const [jobs, setJobs] = useState<JobView[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!team.ready) return;
    let current = true;
    setJobs(null);
    setError(null);

    team.jobs()
      .then(result => {
        if (current) setJobs(result.jobs);
      })
      .catch(reason => {
        if (current) setError(apiErrorMessage(reason));
      });

    return () => {
      current = false;
    };
  }, [team.ready, team.jobs]);

  return { jobs, error };
}
