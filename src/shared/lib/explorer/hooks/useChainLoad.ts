import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChainInfo } from '../chains';
import { errorMessage } from '../format';
import type { Scope } from './useScope';

export type ChainFailure = { chain: ChainInfo; message: string };

/** Public RPCs rate-limit a burst of every chain at once, so walk the scope in waves. */
const MAX_PARALLEL_CHAINS = 6;
/** A chain that never answers must not hold a list page forever. */
const CHAIN_TIMEOUT_MS = 20_000;

function withTimeout<T>(load: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`no answer after ${CHAIN_TIMEOUT_MS / 1000}s`)),
      CHAIN_TIMEOUT_MS
    );
  });

  return Promise.race([load, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Runs the chains a few at a time and reports each value as it arrives. Chains
 * are independent HTTP reads, so one slow network must not hold back the rest.
 */
function orderedFailures(chains: ChainInfo[], failures: Map<number, ChainFailure>): ChainFailure[] {
  return chains.flatMap((chain) => {
    const failure = failures.get(chain.chainId);
    return failure ? [failure] : [];
  });
}

async function loadChains<T>(
  chains: ChainInfo[],
  load: (chain: ChainInfo) => Promise<T>,
  onValue: (chain: ChainInfo, value: T) => void,
  onFailure: (failed: ChainFailure[]) => void
): Promise<ChainFailure[]> {
  const failures = new Map<number, ChainFailure>();
  let next = 0;

  async function worker() {
    while (next < chains.length) {
      const chain = chains[next++];
      if (!chain) return;
      try {
        onValue(chain, await withTimeout(load(chain)));
      } catch (err) {
        failures.set(chain.chainId, { chain, message: errorMessage(err) });
        onFailure(orderedFailures(chains, failures));
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(MAX_PARALLEL_CHAINS, chains.length) }, () => worker())
  );

  return orderedFailures(chains, failures);
}

/**
 * Runs `load` for every chain of the scope and keeps the last value per chain,
 * so a page can extend one chain without refetching the others. Results stream
 * in per chain: the first network that answers renders while the rest load.
 */
export function useChainLoad<T>(
  scope: Scope,
  loadOne: (chain: ChainInfo, previous: T | undefined) => Promise<T>
) {
  const [values, setValues] = useState<Record<number, T>>({});
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState<ChainFailure[]>([]);
  const [error, setError] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const runRef = useRef(0);
  const valuesRef = useRef(values);
  const scopeRef = useRef(scope);
  const loadOneRef = useRef(loadOne);
  valuesRef.current = values;
  scopeRef.current = scope;
  loadOneRef.current = loadOne;

  const load = useCallback(async (extend = false) => {
    const current = ++runRef.current;
    setLoading(true);
    setError(undefined);
    if (!extend) {
      valuesRef.current = {};
      setValues({});
      setLoaded(false);
      setFailed([]);
    }
    try {
      const failures = await loadChains(
        scopeRef.current.chains,
        (chain) => loadOneRef.current(chain, extend ? valuesRef.current[chain.chainId] : undefined),
        (chain, value) => {
          if (current !== runRef.current) return;
          const next = { ...valuesRef.current, [chain.chainId]: value };
          valuesRef.current = next;
          setValues(next);
          setLoaded(true);
        },
        (partial) => {
          if (current === runRef.current) setFailed(partial);
        }
      );
      if (current !== runRef.current) return;
      setFailed(failures);
      // A failure on one chain is fine as long as another chain produced rows;
      // only a scope where everything failed becomes a page error.
      if (failures.length && Object.keys(valuesRef.current).length === 0) {
        const first = failures[0];
        if (first) setError(`${first.chain.name}: ${first.message}`);
      }
    } finally {
      if (current === runRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // oxlint-disable-next-line react/exhaustive-deps -- a new scope key restarts the walk
  }, [scope.key]);

  const memo = useMemo(
    () => ({ values, loaded, failed, error, loading, load }),
    [values, loaded, failed, error, loading, load]
  );
  return memo;
}
