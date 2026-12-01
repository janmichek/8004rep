import { formatDate, shortAddress, txExplorerUrl } from '../../../lib/explorer';
import type { ChainInfo } from '../../../lib/explorer';
import { MIN_NONCE } from '../../../lib/explorer/data/txChecks';
import type { ReviewerInsight } from '../../../lib/explorer/data/reviewerInsights';
import { AddressIdenticon } from '../../marks/AddressIdenticon';
import { Hint } from '../Hint';
import { Skeleton } from '../Skeleton';

type Props = {
  chain: ChainInfo;
  insight: ReviewerInsight | undefined;
  lookupPending: boolean;
};

function nonceChip(nonce: number) {
  if (nonce >= MIN_NONCE) return <span>{nonce} tx</span>;

  return (
    <Hint text={`Transactions sent; under ${MIN_NONCE} is a fresh wallet`} plain>
      <span className="chip warn">{nonce} tx</span>
    </Hint>
  );
}

function fundingLink(chain: ChainInfo, insight: ReviewerInsight) {
  const funding = insight.funding;

  if (!funding) {
    return insight.funding === null ? <span className="muted"> · funder not found</span> : null;
  }

  return (
    <>
      {' · from '}
      <Hint
        text={`First funded ${funding.timestamp ? formatDate(funding.timestamp) : ''} by ${funding.funder}`}
        plain
      >
        <a
          href={txExplorerUrl(chain, funding.txHash)}
          target="_blank"
          rel="noopener noreferrer"
          className="address-mark mono"
        >
          <AddressIdenticon address={funding.funder} />
          {shortAddress(funding.funder)}
        </a>
      </Hint>
    </>
  );
}

export function ReviewerWalletCell({ chain, insight, lookupPending }: Props) {
  if (!insight) {
    return <td>{lookupPending ? <Skeleton width="6em" /> : null}</td>;
  }

  return (
    <td className="nowrap">
      {insight.nonce !== undefined ? nonceChip(insight.nonce) : null}
      {fundingLink(chain, insight)}
    </td>
  );
}
