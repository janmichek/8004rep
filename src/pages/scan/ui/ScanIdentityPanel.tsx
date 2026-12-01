import { formatDate, shortAddress, type ScanAgentDetail } from '../../../shared/lib/explorer';
import { AddressIdenticon, Hint } from '../../../shared/ui';

type Props = { agent: ScanAgentDetail };

export function ScanIdentityPanel({ agent }: Props) {
  return (
    <section className="panel">
      <h3>Identity</h3>
      <dl>
        <dt>Owner</dt>
        <dd>
          {agent.owner ? (
            <Hint text={agent.owner} plain>
              <span className="address-mark mono">
                <AddressIdenticon address={agent.owner} /> {shortAddress(agent.owner)}
              </span>
            </Hint>
          ) : (
            <span className="muted">—</span>
          )}
        </dd>
        <dt>Agent wallet</dt>
        <dd>
          {agent.agentWallet ? (
            <Hint text={agent.agentWallet} plain>
              <span className="address-mark mono">
                <AddressIdenticon address={agent.agentWallet} /> {shortAddress(agent.agentWallet)}
              </span>
            </Hint>
          ) : (
            <span className="muted">not set</span>
          )}
        </dd>
        {agent.createdAt ? (
          <>
            <dt>Registered</dt>
            <dd>{formatDate(agent.createdAt)}</dd>
          </>
        ) : null}
        {agent.supportedTrust.length ? (
          <>
            <dt>Trust models</dt>
            <dd>
              {agent.supportedTrust.map((trust) => (
                <span key={trust} className="chip">
                  {trust}
                </span>
              ))}
            </dd>
          </>
        ) : null}
      </dl>
    </section>
  );
}
