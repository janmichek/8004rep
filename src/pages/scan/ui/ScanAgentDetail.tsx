import type { ScanAgentDetail as ScanAgentRecord } from '../../../shared/lib/explorer';
import type { Network } from '@shared/schemas';
import { ScanAgentHead } from './ScanAgentHead';
import { ScanIdentityPanel } from './ScanIdentityPanel';
import { ScanReputationPanel } from './ScanReputationPanel';
import { ScanServicesPanel } from './ScanServicesPanel';

type Props = {
  agent: ScanAgentRecord;
  id: string;
  network: Network | undefined;
  scanUrl: string;
};

export function ScanAgentDetail({ agent, id, network, scanUrl }: Props) {
  return (
    <>
      <ScanAgentHead agent={agent} id={id} scanUrl={scanUrl} />

      {agent.description ? <p className="description">{agent.description}</p> : null}

      <p className="notice">
        {network?.name ?? `Chain ${agent.chainId}`} is not configured for on-chain reads in repuscan
        yet, so this record comes from 8004scan&apos;s index.
      </p>

      <div className="facts">
        <ScanIdentityPanel agent={agent} />
        <ScanServicesPanel agent={agent} />
      </div>

      <ScanReputationPanel agent={agent} />
    </>
  );
}
