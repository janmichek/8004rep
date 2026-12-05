import { Link } from '@tanstack/react-router';
import { Star } from 'lucide-react';
import { BrandMark, Hint, SourceBadge, WalletMenu } from '../shared/ui';
import { EnvSwitch } from '../features/env-switch';
import { HeaderNetworkSwitch } from '../features/network-picker';
import type { NetworkEnv, ResolvedSource } from '../shared/lib/explorer';

type Props = {
  activeSlug: string;
  routeSlug: string;
  listSlug: string;
  starCount: number;
  resolved?: ResolvedSource | undefined;
  showSource: boolean;
  onSwitch: (value: NetworkEnv) => void;
};

const activeProps = { className: 'router-link-active' };

export function Topbar({
  activeSlug,
  routeSlug,
  listSlug,
  starCount,
  resolved,
  showSource,
  onSwitch,
}: Props) {
  return (
    <header className="topbar">
      <Link
        className="brand"
        to="/agents/$slug"
        params={{ slug: activeSlug }}
        aria-label="repuscan"
      >
        <BrandMark size={28} decorative />
        <span className="brand-word" aria-hidden="true">
          repu<span>scan</span>
        </span>
      </Link>
      <nav className="nav">
        <Link to="/agents/$slug" params={{ slug: activeSlug }} activeProps={activeProps}>
          Agents
        </Link>
        <Link to="/owners/$slug" params={{ slug: listSlug }} activeProps={activeProps}>
          Owners
        </Link>
        <Link to="/reviewers/$slug" params={{ slug: listSlug }} activeProps={activeProps}>
          Reviewers
        </Link>
        <Link to="/feedbacks/$slug" params={{ slug: listSlug }} activeProps={activeProps}>
          Feedbacks
        </Link>
        <Link to="/network/$slug" params={{ slug: activeSlug }} activeProps={activeProps}>
          Network health
        </Link>
        <Link to="/docs" activeProps={activeProps}>
          Docs
        </Link>
      </nav>
      <div className="topbar-right">
        <HeaderNetworkSwitch slug={routeSlug} activeSlug={activeSlug} />
        <EnvSwitch onSwitch={onSwitch} />
        {showSource ? <SourceBadge resolved={resolved} /> : null}
        <Hint text="Starred agents, owners and reviewers" plain>
          <Link
            className="star-link"
            to="/starred"
            activeProps={activeProps}
            aria-label={`Starred (${starCount})`}
          >
            <Star size={15} aria-hidden="true" />
            {starCount > 0 ? <span className="star-count">{starCount}</span> : null}
          </Link>
        </Hint>
        <WalletMenu activeSlug={activeSlug} />
      </div>
    </header>
  );
}
