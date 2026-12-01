import { txExplorerUrl } from '../../lib/explorer';
import type { ChainInfo } from '../../lib/explorer';
import type { Feedback } from '../../lib/explorer/data/types';
import { evidenceUrl } from './feedbackUrls';
import { Hint } from './Hint';

export function FeedbackLinksCell({ row, chain }: { row: Feedback; chain: ChainInfo }) {
  const file = evidenceUrl(row.feedbackURI);

  return (
    <td className="links">
      <div className="link-row">
        {row.txHash ? (
          <Hint text="Open the transaction" plain>
            <a href={txExplorerUrl(chain, row.txHash)} target="_blank" rel="noopener noreferrer">
              tx ↗
            </a>
          </Hint>
        ) : (
          <span className="muted">—</span>
        )}
        {file ? (
          <Hint text="Feedback file (feedbackURI)" plain>
            <a href={file} target="_blank" rel="noopener noreferrer">
              · file ↗
            </a>
          </Hint>
        ) : null}
      </div>
      {row.endpoint ? (
        <Hint text={row.endpoint} plain>
          <span className="endpoint ellipsis">{row.endpoint}</span>
        </Hint>
      ) : null}
    </td>
  );
}
