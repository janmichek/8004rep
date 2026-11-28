/** One agent as the list shows it; the UI compares `tokenId` as a bigint. */
export type IndexedAgent = {
  chainId: number;
  tokenId: bigint;
  name?: string;
  description?: string;
  imageUrl?: string;
  owner: string | null;
  protocols: string[];
  x402: boolean;
  /** 0–100 leaderboard score from 8004scan; null when unrated. rep-1.0 is on the agent page. */
  score: number | null;
  ciLow: number | null;
  ciHigh: number | null;
  confidence: 'low' | 'medium' | 'high';
  unrated: boolean;
  rawAverage: number | null;
  ratedRows: number;
  uniqueWallets: number;
  feedbackCount: number;
  formulaVersion: 'rep-1.0';
  /** Unix seconds. */
  createdAt?: number;
  testnet: boolean;
};

export type IndexedAgentPage = { items: IndexedAgent[]; total: number; hasMore: boolean };
