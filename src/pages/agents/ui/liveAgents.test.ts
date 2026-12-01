import { getAddress } from 'viem';
import { describe, expect, it } from 'vitest';
import type { AgentSummary } from '../../../shared/lib/explorer';
import { liveAgentPage } from './liveAgents';

const agent: AgentSummary = {
  chainId: 1,
  tokenId: 56785n,
  owner: getAddress('0x1111111111111111111111111111111111111111'),
  agentURI: null,
};

describe('liveAgentPage', () => {
  it('leaves the registry total unset when the chain source has no count', async () => {
    const page = await liveAgentPage(
      {
        chainId: 1,
        page: 0,
        pageSize: 25,
        rated: false,
        q: '',
        sort: null,
        order: 'desc',
      },
      async () => ({
        listAgents: async () => ({ items: [agent], hasMore: true }),
      })
    );

    expect(page.items).toHaveLength(1);
    expect(page.hasMore).toBe(true);
    expect(page.total).toBeUndefined();
  });
});
