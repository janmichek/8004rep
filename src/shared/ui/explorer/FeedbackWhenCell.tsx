import type { ChainInfo } from '../../lib/explorer';
import { formatDate, formatTimeline, txExplorerUrl } from '../../lib/explorer';
import { Hint } from './Hint';

type Props = {
  createdAt: number | undefined;
  chain?: ChainInfo | undefined;
  txHash?: string | undefined;
};

export function FeedbackWhenCell({ createdAt, chain, txHash }: Props) {
  if (!createdAt) {
    return (
      <td className="nowrap">
        <span className="muted">—</span>
      </td>
    );
  }

  const label = formatTimeline(createdAt);
  const tip = formatDate(createdAt);

  if (!txHash || !chain) {
    return (
      <td className="nowrap">
        <Hint text={tip} plain>
          <span>{label}</span>
        </Hint>
      </td>
    );
  }

  return (
    <td className="nowrap">
      <Hint text={tip} plain>
        <a href={txExplorerUrl(chain, txHash)} target="_blank" rel="noopener noreferrer">
          {label}
        </a>
      </Hint>
    </td>
  );
}
