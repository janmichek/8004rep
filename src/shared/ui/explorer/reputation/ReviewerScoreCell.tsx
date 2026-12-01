import { formatPercent } from '../../../lib/explorer';
import { Hint } from '../Hint';
import type { ReviewerRow } from './reviewerRow';

export function ReviewerScoreCell({ row }: { row: ReviewerRow }) {
  return (
    <td>
      <Hint
        text={`${formatPercent(row.scoreShare)} of the capped wallet weight, ${formatPercent(row.share)} of counted reviews`}
        plain
      >
        <span className="inline-meter">
          <span className="bar-track" aria-hidden="true">
            <span style={{ width: `${(row.scoreShare ?? 0) * 100}%` }} />
          </span>
          {row.scoreShare === null ? '—' : formatPercent(row.scoreShare)}
        </span>
      </Hint>
    </td>
  );
}
