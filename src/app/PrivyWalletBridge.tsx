import { useEffect } from 'react';
import { usePrivy, useWallets } from '@privy-io/react-auth';
import {
  publishConnectedWallet,
  publishWalletState,
  registerWalletConnector,
  type WalletState,
} from '../shared/lib/explorer';

const DISCONNECTED: WalletState = {
  status: 'disconnected',
  address: undefined,
  chainId: undefined,
  error: undefined,
};

type HostedWallet = {
  address: string;
  chainId: string;
};

type BridgeProps = {
  connect: () => void;
  disconnect: () => Promise<void>;
  ready: boolean;
  walletsReady: boolean;
  wallets: readonly HostedWallet[];
};

/**
 * Provider-agnostic half of the bridge: it publishes a hosted connector's state
 * into the wallet store. Plain props keep it testable without Privy.
 */
export function WalletBridge({ connect, disconnect, ready, walletsReady, wallets }: BridgeProps) {
  useEffect(() => registerWalletConnector({ connect, disconnect }), [connect, disconnect]);

  useEffect(() => {
    if (!ready || !walletsReady) return;

    // Privy orders connected wallets most-recently-connected first.
    const wallet = wallets[0];

    if (wallet === undefined) {
      publishWalletState(DISCONNECTED);

      return;
    }

    publishConnectedWallet(wallet.address, wallet.chainId);
  }, [ready, walletsReady, wallets]);

  return null;
}

/**
 * Bridges Privy's React state into the provider-agnostic wallet store so the
 * header, stars and owner/reviewer links keep reading `useWallet()`.
 */
export function PrivyWalletBridge() {
  const { login, logout, ready } = usePrivy();
  const { wallets, ready: walletsReady } = useWallets();

  return (
    <WalletBridge
      connect={login}
      disconnect={logout}
      ready={ready}
      wallets={wallets}
      walletsReady={walletsReady}
    />
  );
}
