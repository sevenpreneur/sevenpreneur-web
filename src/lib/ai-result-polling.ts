type AIResultQuery = {
  state: {
    data?: { result: { is_done: boolean } };
    dataUpdateCount: number;
    status: string;
  };
};

// Completed reports never poll. Pending jobs back off from 5s to 30s instead
// of hitting Postgres (and rechecking auth) every 2s for the whole generation.
export function aiResultPollInterval(query: AIResultQuery): number | false {
  if (query.state.status === "error" || query.state.data?.result.is_done) {
    return false;
  }
  return Math.min(5_000 * 2 ** Math.floor(query.state.dataUpdateCount / 4), 30_000);
}
