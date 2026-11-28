import { WalletScope } from '../../../shared/ui';
import { AgentsHero } from './AgentsHero';
import { AgentsResults } from './AgentsResults';
import { AgentsToolbar } from './AgentsToolbar';
import { useAgentsView } from './useAgentsView';

export function AgentsPage() {
  const view = useAgentsView();
  const { feed, state, pinned } = view;

  return (
    <>
      <AgentsHero
        chainCount={feed.envChains.length}
        chainName={feed.selectedChain?.name}
        total={feed.agentsQuery.data?.total}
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
        networkValue={view.networkValue}
        networks={feed.envChains.map((chain) => ({
          id: chain.chainId,
          name: chain.name,
          slug: chain.slug,
        }))}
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
