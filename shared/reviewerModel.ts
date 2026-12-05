import type { Address } from 'viem';
import type { TagScale } from './reputation/kinds';

/** The feedback fields the reviewer rules read. */
export type ReviewerRow = {
  client: Address;
  tokenId: bigint;
  chainId?: number;
  value: number;
  tag1?: string;
  revoked: boolean;
  createdAt?: number;
  agentName?: string;
  agentOwner?: Address;
  agentWallet?: Address;
};

/** Rows needed before a rating habit says anything. */
export const MIN_PATTERN_ROWS = 5;

/** Rows within 24h at or above which a reviewer writes in bulk. */
export const BULK_PER_DAY = 10;

/** Agents rated at or above which a reviewer is a mass reviewer. */
export const MASS_AGENTS = 10;

/** Average at or below which a reviewer is harsh (possible review bombing). */
export const HARSH_AVERAGE = 30;

export type ReviewerLabel = 'rubber-stamp' | 'single-agent' | 'bulk' | 'mass' | 'harsh';

/** Chip text, the rule behind it, and how much it should worry a reader. */
export const LABEL_INFO: Record<
  ReviewerLabel,
  { label: string; rule: string; tone: 'warn' | 'info' }
> = {
  'rubber-stamp': {
    label: 'rubber stamp',
    rule: `${MIN_PATTERN_ROWS}+ scored ratings and at least 90% of them carry the same normalised value.`,
    tone: 'warn',
  },
  'single-agent': {
    label: 'one agent only',
    rule: '3+ reviews, every one on the same agent.',
    tone: 'warn',
  },
  bulk: {
    label: 'bulk writer',
    rule: `${BULK_PER_DAY}+ reviews within one 24h window.`,
    tone: 'warn',
  },
  mass: { label: 'mass reviewer', rule: `Rated ${MASS_AGENTS}+ different agents.`, tone: 'info' },
  harsh: {
    label: 'harsh',
    rule: `${MIN_PATTERN_ROWS}+ scored ratings averaging ${HARSH_AVERAGE}/100 or less.`,
    tone: 'info',
  },
};

export type AgentShare = {
  tokenId: bigint;
  chainId?: number;
  agentName?: string;
  rows: number;
  average: number | null;
  /** Scored ratings on this agent only, normalised to 0–100. */
  ratingAverage: number | null;
  revoked: number;
};

export type ReviewerProfile = {
  address: Address;
  rows: number;
  revoked: number;
  agents: number;
  /** Over non-revoked rows, raw values of every kind. */
  average: number | null;
  /** Most common raw value and its share of non-revoked rows. */
  mode: { value: number; share: number } | null;
  /** Scored rating rows only, normalised to 0–100. */
  ratingRows: number;
  ratingAverage: number | null;
  /** Every scored rating, normalised to 0–100, for histograms and charts. */
  ratingValues: number[];
  /** Most common normalised rating and its share of scored ratings, 0–100. */
  ratingMode: { value: number; share: number } | null;
  first?: number;
  last?: number;
  /** Most rows inside any 24h window. */
  peakPerDay: number;
  /** Most rows first. */
  perAgent: AgentShare[];
  /** Networks the rows came from, most rows first; empty when rows carry no chain. */
  chainIds: number[];
  labels: ReviewerLabel[];
};

/** The columns the reviewer directory shows; the detail page builds the full profile. */
export type ReviewerSummary = Pick<
  ReviewerProfile,
  'address' | 'rows' | 'agents' | 'ratingAverage' | 'labels' | 'chainIds'
>;

export type ReviewerProfileContext = {
  /**
   * Tag scales per agent, keyed like `chainId:tokenId`. Supply the scales
   * inferred from each agent's full feedback so a reviewer's slice cannot
   * redefine a tag's scale.
   */
  scalesByAgent?: ReadonlyMap<string, ReadonlyMap<string, TagScale>>;
};

/** Warn labels weigh 2, info labels 1; 0 = nothing notable. */
export function suspicionOf(labels: ReviewerLabel[]): number {
  return labels.reduce((score, label) => score + (LABEL_INFO[label].tone === 'warn' ? 2 : 1), 0);
}
