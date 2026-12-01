import type { Feedback } from '../../lib/explorer/data/types';
import { evidenceUrl } from './feedbackUrls';
import { Hint } from './Hint';

export function FeedbackFileCell({ row }: { row: Feedback }) {
  const file = evidenceUrl(row.feedbackURI);

  return (
    <td className="nowrap">
      {file ? (
        <Hint text="Feedback file (off-chain file)" plain>
          <a href={file} target="_blank" rel="noopener noreferrer">
            · file ↗
          </a>
        </Hint>
      ) : (
        <span className="muted">—</span>
      )}
    </td>
  );
}
