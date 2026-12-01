import { chainById, networkNames } from '../../../shared/lib/explorer';
import { ChainIcon, Hint } from '../../../shared/ui';

type Props = {
  chainIds: number[];
};

export function OwnerNetworksCell({ chainIds }: Props) {
  return (
    <td>
      <Hint text={networkNames(chainIds)} plain>
        <span className="hint-anchor">
          {chainIds.map((id) => {
            const chain = chainById(id);

            return (
              <span key={id} className="chain-cell">
                <ChainIcon chainId={id} name={chain?.name ?? String(id)} size={14} />
                <span className="chain-name">{chain?.shortName ?? id}</span>
              </span>
            );
          })}
        </span>
      </Hint>
    </td>
  );
}
