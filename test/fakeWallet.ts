import type { Address } from 'viem';

export const WALLET: Address = '0x84ca6e56675ad9322956048af71f6179e0dd0806';

type Fake = {
  accounts?: string[];
  chainId?: string;
  noChain?: boolean;
  reject?: boolean;
};

export type WalletStub = {
  calls: string[];
};

/** Install an EIP-1193 provider on window for wallet UI tests. */
export function installWallet(stub: Fake = {}): WalletStub {
  const calls: string[] = [];
  const accounts = stub.accounts ?? [WALLET];
  const chainId = stub.chainId ?? '0x2105';

  const provider = {
    async request({ method }: { method: string }): Promise<string[] | string | null> {
      calls.push(method);

      if (stub.reject) throw new Error('rejected');

      if (method === 'eth_requestAccounts' || method === 'eth_accounts') return accounts;

      if (method === 'eth_chainId') return stub.noChain ? null : chainId;

      return null;
    },
  };

  Object.defineProperty(window, 'ethereum', {
    configurable: true,
    value: provider,
  });

  return { calls };
}

export function removeWallet(): void {
  Reflect.deleteProperty(window, 'ethereum');
}
