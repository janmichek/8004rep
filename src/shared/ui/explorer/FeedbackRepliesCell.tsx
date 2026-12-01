import { shortAddress } from '../../lib/explorer';
import type { ListRow } from './feedbackListTypes';
import { Hint } from './Hint';

export function FeedbackRepliesCell({ entry }: { entry: ListRow }) {
  const responses = entry.row.responses;

  const tip = responses
    ?.map((reply) => `${shortAddress(reply.responder)}${reply.uri ? ` → ${reply.uri}` : ''}`)
    .join('\n');

  return (
    <td>
      {responses?.length && tip ? (
        <Hint text={tip} plain>
          <span className="chip accent">↩ {responses.length}</span>
        </Hint>
      ) : null}
    </td>
  );
}
