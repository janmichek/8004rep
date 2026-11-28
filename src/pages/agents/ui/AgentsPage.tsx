import { WalletScope } from '../../../shared/ui';
import { AgentsHero } from './AgentsHero';
import { AgentsResults } from './AgentsResults';
import { AgentsToolbar } from './AgentsToolbar';
import { useAgentsView } from './useAgentsView';

export function AgentsPage() {
  const view = useAgentsView();
  const { feed, state, pinned } = view;
  // A chain with no cursor has never been backfilled; an empty page is not a zero count.
  const unindexed = feed.selectedChain?.lastIndexedBlock === null;

  return (
    <>
      <AgentsHero
        chainCount={feed.envChains.length}
        initialQuery={state.q}
        onSearch={(query) => state.pushQuery({ q: query, page: 0 })}
      />
      <WalletScope slug={view.walletSlug} />
      <AgentsToolbar
        envLabel={view.env === 'testnet' ? 'Testnet' : 'Mainnet'}
        network={
          feed.selectedChain
            ? { id: feed.selectedChain.chainId, name: feed.selectedChain.name }
            : undefined
        }
        loading={feed.agentsQuery.isLoading}
        rated={state.rated}
        unindexed={unindexed}
        networkValue={view.networkValue}
        networks={feed.envChains.map((chain) => ({
          id: chain.chainId,
          name: chain.name,
          slug: chain.slug,
        }))}
        indexedCount={feed.indexedCount}
        readingLive={feed.readingLive}
        onToggleRated={() => state.pushQuery({ rated: !state.rated, page: 0 })}
        onNetworkChange={view.switchNetwork}
        total={feed.agentsQuery.data?.total}
      />
      <AgentsResults
        error={feed.agentsQuery.error ? String(feed.agentsQuery.error) : undefined}
        loading={feed.agentsQuery.isLoading}
        pinned={pinned.pinned}
        feed={pinned.feed}
        hasRows={pinned.hasRows}
        unindexed={unindexed}
        networkName={feed.selectedChain?.name}
        q={state.q}
        rated={state.rated}
        page={state.page}
        pageSize={state.pageSize}
        sort={state.sort}
        order={state.order}
        slug={view.slug}
        chainQuery={state.chainQuery}
        data={feed.agentsQuery.data}
        chains={feed.chainMap}
        registeredSort={state.registeredSort}
        scoreSort={state.scoreSort}
        feedbackSort={state.feedbackSort}
        onSort={state.toggleSort}
        onRetry={() => {
          void feed.agentsQuery.refetch();
        }}
      />
    </>
  );
}
