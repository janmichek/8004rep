import type { IndexedAgent } from '../../../../shared/lib/explorer';
import { ChainIcon, Hint } from '../../../../shared/ui';
import type { Network } from '@shared/schemas';

type Props = {
  agent: IndexedAgent;
  chain: Network | undefined;
};

export function AgentChainCell({ agent, chain }: Props) {
  return (
    <td>
      <span className="chain-cell">
        <ChainIcon chainId={agent.chainId} name={chain?.name} size={14} />
        <Hint text={chain?.name} plain>
          <span className="chain-name">{chain?.name ?? `Chain ${agent.chainId}`}</span>
        </Hint>
      </span>
    </td>
  );
}
