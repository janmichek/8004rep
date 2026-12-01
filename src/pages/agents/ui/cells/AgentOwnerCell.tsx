import { Link } from '@tanstack/react-router';
import { shortAddress, type ChainInfo, type IndexedAgent } from '../../../../shared/lib/explorer';
import { AddressIdenticon, Hint } from '../../../../shared/ui';

type Props = {
  agent: IndexedAgent;
  known: ChainInfo | undefined;
};

export function AgentOwnerCell({ agent, known }: Props) {
  if (!agent.owner) {
    return (
      <td>
        <span className="muted">—</span>
      </td>
    );
  }

  const mark = (
    <>
      <AddressIdenticon address={agent.owner} />
      {shortAddress(agent.owner)}
    </>
  );

  if (!known) {
    return (
      <td>
        <Hint text={agent.owner} plain>
          <span className="address-mark mono">{mark}</span>
        </Hint>
      </td>
    );
  }

  return (
    <td>
      <Hint text={agent.owner} plain>
        <Link
          to="/owners/$slug/$address"
          params={{ slug: known.slug, address: agent.owner }}
          className="address-mark mono"
        >
          {mark}
        </Link>
      </Hint>
    </td>
  );
}
