import { useNavigate } from '@tanstack/react-router';
import {
  CHAINS,
  formatDate,
  formatTimeline,
  useIsStarred,
  type IndexedAgent,
} from '../../../shared/lib/explorer';
import type { Network } from '@shared/schemas';
import { AgentChainCell } from './cells/AgentChainCell';
import { AgentIdentityCell } from './cells/AgentIdentityCell';
import { AgentOwnerCell } from './cells/AgentOwnerCell';
import { AgentScoreCell } from './cells/AgentScoreCell';
import { AgentServicesCell } from './cells/AgentServicesCell';
import { Hint } from '../../../shared/ui';

type Props = {
  agent: IndexedAgent;
  chains: Map<number, Network>;
  pinned?: boolean | undefined;
};

function isNestedControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;

  return Boolean(target.closest('a, button, input, select, textarea, label'));
}

export function AgentRow({ agent, chains, pinned }: Props) {
  const navigate = useNavigate();
  const known = CHAINS.find((chain) => chain.chainId === agent.chainId);
  const chain = chains.get(agent.chainId);
  const name = agent.name || `Agent #${agent.tokenId.toString()}`;
  const services = agent.protocols.map((protocol) => protocol.toUpperCase());
  const createdAt = agent.createdAt ? formatTimeline(agent.createdAt) : '—';
  const createdTitle = agent.createdAt ? formatDate(agent.createdAt) : undefined;
  const starred = useIsStarred('agent', agent.chainId, agent.tokenId);
  const rowClass = `row-link${pinned || starred ? ' starred' : ''}`;

  function open() {
    if (known) {
      void navigate({
        to: '/agents/$slug/$id',
        params: { slug: known.slug, id: agent.tokenId.toString() },
      });

      return;
    }

    void navigate({
      to: '/scan/$chainId/$id',
      params: { chainId: String(agent.chainId), id: agent.tokenId.toString() },
    });
  }

  return (
    <tr
      className={rowClass}
      role="link"
      tabIndex={0}
      aria-label={`Open ${name}`}
      onClick={(event) => {
        if (isNestedControl(event.target)) return;

        open();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      }}
    >
      <AgentIdentityCell agent={agent} name={name} />
      <td className="num">#{agent.tokenId.toString()}</td>
      <AgentChainCell agent={agent} chain={chain} />
      <AgentServicesCell agent={agent} services={services} />
      <AgentScoreCell agent={agent} />
      <td className="num">{agent.feedbackCount}</td>
      <AgentOwnerCell agent={agent} known={known} />
      <td className="num">
        <Hint text={createdTitle} plain>
          <span>{createdAt}</span>
        </Hint>
      </td>
    </tr>
  );
}
