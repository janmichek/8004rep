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
  /** 0–100 `rep-1.0` score; null when the agent is unrated. */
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

export type IndexedAgentPage = {
  items: IndexedAgent[];
  total?: number | undefined;
  hasMore: boolean;
};
