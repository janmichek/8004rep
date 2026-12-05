import type { Address } from 'viem';
import { classify } from './reputation/kinds';
import {
  BULK_PER_DAY,
  HARSH_AVERAGE,
  MASS_AGENTS,
  MIN_PATTERN_ROWS,
  type AgentShare,
  type ReviewerLabel,
  type ReviewerProfile,
  type ReviewerProfileContext,
  type ReviewerRow,
} from './reviewerModel';

const DAY = 86400;
const STAMP_SHARE = 0.9;

function mean(xs: number[]): number | null {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

function modeOf(values: number[]): { value: number; share: number } | null {
  if (!values.length) return null;

  const counts = new Map<number, number>();

  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);

  const top = [...counts.entries()].toSorted((a, b) => b[1] - a[1])[0];

  return top ? { value: top[0], share: top[1] / values.length } : null;
}

/** Most rows within any window of `span` seconds over sorted times. */
export function peakWithin(times: number[], span: number): number {
  const sorted = times.toSorted((a, b) => a - b);
  let best = 0;
  let start = 0;

  for (let end = 0; end < sorted.length; end++) {
    const latest = sorted[end] ?? 0;

    while (start < end && latest - (sorted[start] ?? 0) > span) start += 1;

    best = Math.max(best, end - start + 1);
  }

  return best;
}

function groupByAgent(rows: readonly ReviewerRow[]): Map<string, ReviewerRow[]> {
  const byAgent = new Map<string, ReviewerRow[]>();

  for (const row of rows) {
    const key = `${row.chainId ?? ''}:${row.tokenId}`;
    const group = byAgent.get(key);

    if (group) group.push(row);
    else byAgent.set(key, [row]);
  }

  return byAgent;
}

function agentShareOf(
  key: string,
  group: ReviewerRow[],
  context: ReviewerProfileContext,
  ratingValues: number[]
): AgentShare {
  const live = group.filter((row) => !row.revoked);
  const scales = context.scalesByAgent?.get(key);
  const { rows: rated } = scales ? classify(live, { scales }) : classify(live);

  const agentRatings = rated.flatMap((cell) =>
    cell.kind === 'rating' && cell.r !== null ? [cell.r * 100] : []
  );

  for (const rating of agentRatings) ratingValues.push(rating);

  const first = group[0];

  const share: AgentShare = {
    tokenId: first?.tokenId ?? 0n,
    rows: group.length,
    average: mean(live.map((row) => row.value)),
    ratingAverage: mean(agentRatings),
    revoked: group.length - live.length,
  };

  if (first?.chainId !== undefined) share.chainId = first.chainId;

  const name = group.find((row) => row.agentName)?.agentName;

  if (name) share.agentName = name;

  return share;
}

function pushIf(labels: ReviewerLabel[], label: ReviewerLabel, matches: boolean): void {
  if (matches) labels.push(label);
}

function labelsOf(input: {
  ratingMode: { share: number } | null;
  ratingValues: number[];
  rows: number;
  agents: number;
  peakPerDay: number;
  ratingAverage: number | null;
}): ReviewerLabel[] {
  const labels: ReviewerLabel[] = [];

  const stamped =
    input.ratingMode !== null &&
    input.ratingValues.length >= MIN_PATTERN_ROWS &&
    input.ratingMode.share >= STAMP_SHARE;

  const harsh =
    input.ratingAverage !== null &&
    input.ratingValues.length >= MIN_PATTERN_ROWS &&
    input.ratingAverage <= HARSH_AVERAGE;

  pushIf(labels, 'rubber-stamp', stamped);
  pushIf(labels, 'single-agent', input.rows >= 3 && input.agents === 1);
  pushIf(labels, 'bulk', input.peakPerDay >= BULK_PER_DAY);
  pushIf(labels, 'mass', input.agents >= MASS_AGENTS);
  pushIf(labels, 'harsh', harsh);

  return labels;
}

function chainIdsOf(rows: readonly ReviewerRow[]): number[] {
  const perChain = new Map<number, number>();

  for (const row of rows) {
    if (row.chainId === undefined) continue;
    perChain.set(row.chainId, (perChain.get(row.chainId) ?? 0) + 1);
  }

  return [...perChain.entries()].toSorted((a, b) => b[1] - a[1] || a[0] - b[0]).map(([id]) => id);
}

/** What one address's feedback, across agents, says about how it reviews. */
export function buildReviewerProfile(
  address: Address,
  rows: readonly ReviewerRow[],
  context: ReviewerProfileContext = {}
): ReviewerProfile {
  const live = rows.filter((row) => !row.revoked);
  const values = live.map((row) => row.value);
  const dates: number[] = [];

  for (const row of rows) {
    if (row.createdAt !== undefined) dates.push(row.createdAt);
  }

  const ratingValues: number[] = [];

  const perAgent = [...groupByAgent(rows).entries()]
    .map(([key, group]) => agentShareOf(key, group, context, ratingValues))
    .toSorted((a, b) => b.rows - a.rows || (a.tokenId < b.tokenId ? -1 : 1));

  const ratingMode = modeOf(ratingValues);
  const ratingAverage = mean(ratingValues);
  const peakPerDay = peakWithin(dates, DAY);

  const profile: ReviewerProfile = {
    address,
    rows: rows.length,
    revoked: rows.length - live.length,
    agents: perAgent.length,
    average: mean(values),
    mode: modeOf(values),
    ratingRows: ratingValues.length,
    ratingAverage,
    ratingValues,
    ratingMode,
    peakPerDay,
    perAgent,
    chainIds: chainIdsOf(rows),
    labels: labelsOf({
      ratingMode,
      ratingValues,
      rows: rows.length,
      agents: perAgent.length,
      peakPerDay,
      ratingAverage,
    }),
  };

  if (dates.length) {
    profile.first = dates.reduce((a, b) => Math.min(a, b));
    profile.last = dates.reduce((a, b) => Math.max(a, b));
  }

  return profile;
}
