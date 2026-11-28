import type { ScorableAgent, ScoreFeedbackRow, ScorerStore } from './scorerTypes';

/** One feedback query per chain for a scoring batch. */
export async function loadFeedback(
  store: ScorerStore,
  agents: readonly ScorableAgent[]
): Promise<Map<string, ScoreFeedbackRow[]>> {
  const tokenIds = new Map<number, string[]>();

  for (const agent of agents) {
    const list = tokenIds.get(agent.chainId) ?? [];
    list.push(agent.tokenId);
    tokenIds.set(agent.chainId, list);
  }

  const grouped = new Map<string, ScoreFeedbackRow[]>();

  for (const [chainId, ids] of tokenIds) {
    const rows = await store.feedbackForAgents(chainId, ids);

    for (const row of rows) {
      const key = `${row.chainId}:${row.tokenId}`;
      const list = grouped.get(key) ?? [];
      list.push(row);
      grouped.set(key, list);
    }
  }

  return grouped;
}
