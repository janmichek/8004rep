import { useNavigate, useRouterState } from '@tanstack/react-router';
import { ALL_NETWORKS, chainsForEnv, useNetworkEnv } from '../../../shared/lib/explorer';
import { SelectMenu } from '../../../shared/ui';

type ListRoute =
  | '/agents/$slug'
  | '/network/$slug'
  | '/owners/$slug'
  | '/reviewers/$slug'
  | '/feedbacks/$slug';

type Destination = { to: ListRoute; slug: string };

type Props = {
  /** Current route slug, including the `all` scope. */
  slug: string;
  /** The chain the route resolves to; used when the current route is a detail page. */
  activeSlug: string;
};

const LIST_BASES = {
  agents: '/agents/$slug',
  network: '/network/$slug',
  owners: '/owners/$slug',
  reviewers: '/reviewers/$slug',
  feedbacks: '/feedbacks/$slug',
} satisfies Record<string, ListRoute>;

function routeFor(base: string): ListRoute {
  switch (base) {
    case 'network':
      return LIST_BASES.network;
    case 'owners':
      return LIST_BASES.owners;
    case 'reviewers':
      return LIST_BASES.reviewers;
    case 'feedbacks':
      return LIST_BASES.feedbacks;
    default:
      return LIST_BASES.agents;
  }
}

function destination(pathname: string, value: string): Destination {
  const base = pathname.split('/')[1] ?? '';

  if (base === 'network') {
    return { to: '/network/$slug', slug: value === ALL_NETWORKS ? '' : value };
  }

  if (base === 'owners') return { to: '/owners/$slug', slug: value };

  if (base === 'reviewers') return { to: '/reviewers/$slug', slug: value };

  return { to: routeFor(base), slug: value };
}

/**
 * The chain scope lives in the header on every page, so switching networks is
 * always one click away instead of hiding in a page toolbar.
 */
export function HeaderNetworkSwitch({ slug, activeSlug }: Props) {
  const [env] = useNetworkEnv();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const chains = chainsForEnv(env);
  const selected = slug === ALL_NETWORKS ? ALL_NETWORKS : activeSlug;

  const options = [
    ...(pathname.startsWith('/network/') ? [] : [{ value: ALL_NETWORKS, label: 'All networks' }]),
    ...chains.map((chain) => ({
      value: chain.slug,
      label: chain.name,
      chainId: chain.chainId,
    })),
  ];

  function switchTo(value: string) {
    if (!value) return;

    const target = destination(pathname, value);

    if (target.slug === '') {
      void navigate({ to: '/network/$slug', params: { slug: activeSlug } });

      return;
    }

    if (target.slug === selected && pathname.split('/').filter(Boolean).length <= 2) return;

    void navigate({ to: target.to, params: { slug: target.slug } });
  }

  return (
    <div className="header-network">
      <SelectMenu compact label="Network" value={selected} options={options} onChange={switchTo} />
    </div>
  );
}
