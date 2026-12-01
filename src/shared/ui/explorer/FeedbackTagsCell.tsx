import type { Feedback } from '../../lib/explorer/data/types';
import { Hint } from './Hint';

export function FeedbackTagsCell({ row }: { row: Feedback }) {
  return (
    <td className="tags">
      {row.tag1 ? (
        <Hint text={row.tag1} plain>
          <span className="chip clip-chip">{row.tag1}</span>
        </Hint>
      ) : null}
      {row.tag2 ? (
        <Hint text={row.tag2} plain>
          <span className="chip clip-chip">{row.tag2}</span>
        </Hint>
      ) : null}
    </td>
  );
}
