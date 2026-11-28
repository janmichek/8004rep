import {
  buildReputationReport,
  inferTagScales,
  type FeedbackInput,
  type FeedbackResponseInput,
  type TagScale,
} from '../../shared/reputation';

export type {
  ScorableAgent,
  ScoreFeedbackRow,
  ScorerOptions,
  ScorerResult,
  ScorerStore,
} from './scorerTypes';

import { loadFeedback } from './scorerLoad';
import type {
  DrainOptions,
  ScorableAgent,
  ScoreFeedbackRow,
  ScorerOptions,
  ScorerResult,
  ScorerStore,
  SelfAddresses,
} from './scorerTypes';

function toInput(row: ScoreFeedbackRow): FeedbackInput {
  const responses: FeedbackResponseInput[] = row.responses.map((response) => {
    const input: FeedbackResponseInput = { responder: response.responder };

    if (response.uri) input.uri = response.uri;

    if (response.createdAt !== null) input.createdAt = response.createdAt;

    if (response.txHash) input.txHash = response.txHash;

    return input;
  });

  const input: FeedbackInput = {
    client: row.client,
    value: row.value,
    revoked: row.revoked,
    responses,
  };

  if (row.tag1) input.tag1 = row.tag1;

  if (row.tag2) input.tag2 = row.tag2;

  if (row.endpoint) input.endpoint = row.endpoint;

  if (row.feedbackUri) input.feedbackURI = row.feedbackUri;

  if (row.createdAt !== null) input.createdAt = row.createdAt;

  if (row.txHash) input.txHash = row.txHash;

  return input;
}

function selfList(agent: SelfAddresses): string[] {
  return [agent.owner, agent.agentWallet].flatMap((address) => (address ? [address] : []));
}

type ScoreJob = {
  agent: ScorableAgent;
  rows: readonly ScoreFeedbackRow[];
  scales: ReadonlyMap<string, TagScale>;
  now: number;
};

function scoreAgent(job: ScoreJob) {
  return buildReputationReport(job.rows.map(toInput), {
    self: selfList(job.agent),
    scales: job.scales,
    now: job.now,
  });
}

async function rebuildScales(
  store: ScorerStore,
  chainId: number
): Promise<ReadonlyMap<string, TagScale>> {
  const scales = inferTagScales(await store.scaleRows(chainId));

  await store.saveTagScales(chainId, scales);

  return scales;
}

async function scalesFor(
  store: ScorerStore,
  chainId: number,
  cache: Map<number, ReadonlyMap<string, TagScale>>
): Promise<ReadonlyMap<string, TagScale>> {
  const cached = cache.get(chainId);

  if (cached) return cached;

  const saved = await store.tagScales(chainId);
  const scales = saved ?? (await rebuildScales(store, chainId));
  cache.set(chainId, scales);

  return scales;
}

type ReadyScore = { chainId: number; tokenId: string; report: ReturnType<typeof scoreAgent> };

async function commitReady(
  store: ScorerStore,
  ready: readonly ReadyScore[],
  now: number,
  failure: { label: string; log?: ((message: string) => void) | undefined }
): Promise<boolean> {
  try {
    await store.commitScores(ready, now);

    return false;
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : 'scoring failed';
    const agent = ready[0];

    if (agent) failure.log?.(`${failure.label} ${agent.chainId}:${agent.tokenId}: ${message}`);

    return true;
  }
}

async function drainDirty(options: DrainOptions): Promise<number> {
  const { store, chainId, scales, batchSize, now } = options;
  let scored = 0;

  for (;;) {
    const agents = await store.dirtyAgents(chainId, batchSize);
    const rows = await loadFeedback(store, agents);

    const ready = agents.map((agent) => ({
      chainId: agent.chainId,
      tokenId: agent.tokenId,
      report: scoreAgent({
        agent,
        rows: rows.get(`${agent.chainId}:${agent.tokenId}`) ?? [],
        scales,
        now,
      }),
    }));

    const failed = await commitReady(store, ready, now, {
      label: 'score failed',
      log: options.log,
    });

    if (!failed) scored += ready.length;

    if (failed || agents.length < batchSize) return scored;
  }
}

type StaleDrain = {
  store: ScorerStore;
  scalesByChain: Map<number, ReadonlyMap<string, TagScale>>;
  batchSize: number;
  now: number;
  log?: ((message: string) => void) | undefined;
};

async function scoreStaleBatch(
  batch: readonly ScorableAgent[],
  args: StaleDrain
): Promise<boolean> {
  const rows = await loadFeedback(args.store, batch);
  const ready: ReadyScore[] = [];

  for (const agent of batch) {
    const scales = await scalesFor(args.store, agent.chainId, args.scalesByChain);
    const key = `${agent.chainId}:${agent.tokenId}`;

    ready.push({
      chainId: agent.chainId,
      tokenId: agent.tokenId,
      report: scoreAgent({
        agent,
        rows: rows.get(key) ?? [],
        scales,
        now: args.now,
      }),
    });
  }

  return commitReady(args.store, ready, args.now, {
    label: 'stale score failed',
    log: args.log,
  });
}

async function drainStale(args: StaleDrain): Promise<number> {
  let stale = 0;

  for (;;) {
    const batch = await args.store.staleAgents(args.batchSize);

    if (batch.length === 0) return stale;

    const failed = await scoreStaleBatch(batch, args);

    if (!failed) stale += batch.length;

    if (failed || batch.length < args.batchSize) return stale;
  }
}

/**
 * Materializes `rep-1.0`. Dirty chains get fresh chain-wide tag scales first,
 * then each dirty agent is scored in batches; the daily sweep recalculates
 * decay for agents with no new events.
 */
export async function runScorer(options: ScorerOptions): Promise<ScorerResult> {
  const { store, now } = options;
  const batchSize = options.batchSize ?? 50;
  const dirtyChains = await store.chainsWithDirtyAgents();
  const scalesByChain = new Map<number, ReadonlyMap<string, TagScale>>();
  let agents = 0;
  let tags = 0;

  for (const chainId of dirtyChains) {
    const scales = await scalesFor(store, chainId, scalesByChain);
    tags += scales.size;
    agents += await drainDirty({ store, chainId, scales, batchSize, now, log: options.log });
  }

  const stale = await drainStale({ store, scalesByChain, batchSize, now, log: options.log });

  return { chains: dirtyChains.length, agents, stale, tags };
}
