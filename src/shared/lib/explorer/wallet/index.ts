import { isAddress, type Address } from 'viem';
import { z } from 'zod';

export type WalletStatus = 'disconnected' | 'connecting' | 'connected';

export type WalletState = {
  status: WalletStatus;
  address: Address | undefined;
  chainId: number | undefined;
  error: string | undefined;
};

type EthereumProvider = {
  request(args: {
    method: 'eth_requestAccounts' | 'eth_accounts' | 'eth_chainId';
  }): Promise<unknown>;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

const OFF_KEY = '8004rep:wallet-off';
const accountsSchema = z.array(z.string());
const chainSchema = z.string().regex(/^0x[0-9a-f]+$/i);

const DISCONNECTED: WalletState = {
  status: 'disconnected',
  address: undefined,
  chainId: undefined,
  error: undefined,
};

function provider(): EthereumProvider | undefined {
  if (typeof window === 'undefined') return undefined;

  return window.ethereum;
}

function parseAddress(value: unknown): Address | undefined {
  const accounts = accountsSchema.safeParse(value);

  if (!accounts.success) return undefined;

  const first = accounts.data[0];

  if (!first || !isAddress(first, { strict: false })) return undefined;

  return first;
}

function parseChainId(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;

  if (!chainSchema.safeParse(value).success) return undefined;

  return Number.parseInt(value, 16);
}

function optedOut(): boolean {
  try {
    return localStorage.getItem(OFF_KEY) === '1';
  } catch {
    return false;
  }
}

function rememberOptOut(value: boolean): void {
  try {
    if (value) localStorage.setItem(OFF_KEY, '1');
    else localStorage.removeItem(OFF_KEY);
  } catch {
    // Private mode: the in-memory state still holds for this session.
  }
}

type Listener = () => void;
const listeners = new Set<Listener>();

let current: WalletState = DISCONNECTED;

function publish(next: WalletState): void {
  current = next;
  listeners.forEach((listener) => listener());
}

export function getWallet(): WalletState {
  return current;
}

export function subscribeWallet(listener: Listener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function hasInjectedWallet(): boolean {
  return provider() !== undefined;
}

export async function connectWallet(): Promise<void> {
  const eth = provider();

  if (!eth) {
    publish({ ...DISCONNECTED, error: 'No browser wallet detected' });

    return;
  }

  publish({ ...current, status: 'connecting', error: undefined });

  try {
    const address = parseAddress(await eth.request({ method: 'eth_requestAccounts' }));

    if (!address) {
      publish({ ...DISCONNECTED, error: 'The wallet returned no account' });

      return;
    }

    const chainId = parseChainId(await eth.request({ method: 'eth_chainId' }));

    rememberOptOut(false);
    publish({ status: 'connected', address, chainId, error: undefined });
  } catch {
    publish({ ...DISCONNECTED, error: 'Wallet connection was rejected' });
  }
}

export function disconnectWallet(): void {
  rememberOptOut(true);
  publish(DISCONNECTED);
}

/** Silent restore after a reload, unless the user disconnected in this browser. */
export async function restoreWallet(): Promise<void> {
  if (current.status !== 'disconnected' || optedOut()) return;

  const eth = provider();

  if (!eth) return;

  try {
    const address = parseAddress(await eth.request({ method: 'eth_accounts' }));

    if (!address) return;

    const chainId = parseChainId(await eth.request({ method: 'eth_chainId' }));

    publish({ status: 'connected', address, chainId, error: undefined });
  } catch {
    // A locked wallet is not an error worth showing on load.
  }
}

/** Called on tab focus so a wallet switch in the extension reaches the page. */
export async function refreshWallet(): Promise<void> {
  if (current.status !== 'connected') return;

  const eth = provider();

  if (!eth) return;

  try {
    const address = parseAddress(await eth.request({ method: 'eth_accounts' }));

    if (!address) {
      publish(DISCONNECTED);

      return;
    }

    const chainId = parseChainId(await eth.request({ method: 'eth_chainId' }));

    if (address !== current.address || chainId !== current.chainId) {
      publish({ status: 'connected', address, chainId, error: undefined });
    }
  } catch {
    // Keep the last known account; the next explicit action retries.
  }
}
