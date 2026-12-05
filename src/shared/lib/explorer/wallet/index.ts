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

const OFF_KEY = 'repuscan:wallet-off';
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

/**
 * A hosted connector (Privy) registered by the app layer. Keeping the store
 * provider-agnostic means every wallet consumer still reads one state object.
 */
export type WalletConnector = {
  connect: () => void;
  disconnect: () => Promise<void>;
};

type Listener = () => void;
const listeners = new Set<Listener>();

let current: WalletState = DISCONNECTED;
let connector: WalletConnector | undefined;

function publish(next: WalletState): void {
  current = next;
  listeners.forEach((listener) => listener());
}

function sameState(left: WalletState, right: WalletState): boolean {
  return (
    left.status === right.status &&
    left.address === right.address &&
    left.chainId === right.chainId &&
    left.error === right.error
  );
}

/** Register the hosted connector. Returns an unregister for effect cleanup. */
export function registerWalletConnector(next: WalletConnector): () => void {
  connector = next;

  return () => {
    if (connector === next) connector = undefined;
  };
}

/** True when either the hosted connector or an injected extension can connect. */
export function canConnectWallet(): boolean {
  return connector !== undefined || provider() !== undefined;
}

/** The hosted connector owns the state while registered; the bridge publishes it. */
export function publishWalletState(next: WalletState): void {
  if (!sameState(current, next)) publish(next);
}

/** Publish a connected wallet from a hosted connector, ignoring malformed addresses. */
export function publishConnectedWallet(
  address: string,
  chainId: string | number | undefined
): void {
  if (!isAddress(address, { strict: false })) return;

  publishWalletState({
    status: 'connected',
    address,
    chainId: walletChainId(chainId),
    error: undefined,
  });
}

/** Privy reports CAIP-2 chain references such as `eip155:8453`. */
export function walletChainId(value: string | number | undefined): number | undefined {
  if (typeof value === 'number') return Number.isInteger(value) ? value : undefined;
  if (value === undefined) return undefined;

  const match = /^eip155:(\d+)$/.exec(value);
  const digits = match?.[1];

  return digits === undefined ? undefined : Number.parseInt(digits, 10);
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

export async function connectWallet(): Promise<void> {
  if (connector !== undefined) {
    rememberOptOut(false);
    connector.connect();

    return;
  }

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

  if (connector !== undefined) {
    void connector.disconnect().catch(() => {
      // The local state is already signed out; the next load starts disconnected.
    });
  }
}

/** Silent restore after a reload, unless the user disconnected in this browser. */
export async function restoreWallet(): Promise<void> {
  if (connector !== undefined || current.status !== 'disconnected' || optedOut()) return;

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
  if (connector !== undefined || current.status !== 'connected') return;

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
