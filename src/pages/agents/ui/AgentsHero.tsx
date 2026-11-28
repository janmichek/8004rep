import { ArrowUpRight, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { HeroSignalPanel } from './HeroSignalPanel';

type Props = {
  chainCount: number;
  chainName?: string | undefined;
  total?: number | undefined;
  initialQuery: string;
  onSearch: (query: string) => void;
};

export function AgentsHero({ chainCount, chainName, total, initialQuery, onSearch }: Props) {
  const [input, setInput] = useState(initialQuery);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch(input);
  }

  const scope = chainName ?? `${chainCount} networks`;

  return (
    <header className="agents-hero">
      <div className="hero-grid" aria-hidden="true" />
      <div className="hero-copy">
        <p className="hero-kicker">
          <span className="hero-kicker-dot" />
          ERC-8004 reputation index
          <span className="hero-kicker-scope">{scope}</span>
        </p>
        <h1>
          Reputation,
          <br />
          <em>provable by design.</em>
        </h1>
        <p className="hero-lead">
          An independent score for every ERC-8004 agent. Read the on-chain feedback, the exclusions
          and the interval — not the marketing.
        </p>

        <form className="hero-search" role="search" onSubmit={submit}>
          <label className="hero-search-field">
            <Search size={18} aria-hidden="true" />
            <input
              key={initialQuery}
              defaultValue={initialQuery}
              onChange={(event) => setInput(event.target.value)}
              type="search"
              placeholder="Search by agent name, token ID or owner"
              aria-label="Search agents"
            />
          </label>
          <button type="submit" className="btn btn-primary hero-search-btn">
            Scan agents
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </form>

        <dl className="hero-facts">
          <div>
            <dt>Indexed</dt>
            <dd>{total === undefined ? '—' : total.toLocaleString()}</dd>
            <span>agents in scope</span>
          </div>
          <div>
            <dt>Networks</dt>
            <dd>{chainCount}</dd>
            <span>on-chain reads</span>
          </div>
          <div>
            <dt>Weight</dt>
            <dd>1 : 1</dd>
            <span>wallet vote</span>
          </div>
          <div>
            <dt>Formula</dt>
            <dd>rep-1.0</dd>
            <span>published spec</span>
          </div>
        </dl>
      </div>

      <HeroSignalPanel />
    </header>
  );
}
