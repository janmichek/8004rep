import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  canConnectWallet,
  connectWallet,
  disconnectWallet,
  getWallet,
  publishWalletState,
  type WalletState,
} from '../shared/lib/explorer';
import { WALLET } from '../../test/fakeWallet';
import { WalletBridge } from './PrivyWalletBridge';

const DISCONNECTED: WalletState = {
  status: 'disconnected',
  address: undefined,
  chainId: undefined,
  error: undefined,
};

const noop = async () => undefined;

function renderBridge(overrides: Partial<Parameters<typeof WalletBridge>[0]> = {}) {
  const connect = vi.fn();
  const disconnect = vi.fn(noop);

  const view = render(
    <WalletBridge
      connect={connect}
      disconnect={disconnect}
      ready
      walletsReady
      wallets={[]}
      {...overrides}
    />
  );

  return { view, connect, disconnect };
}

beforeEach(() => {
  publishWalletState(DISCONNECTED);
});

afterEach(() => {
  cleanup();
  disconnectWallet();
});

describe('WalletBridge', () => {
  test('registers the hosted connector for the wallet store', async () => {
    expect(canConnectWallet()).toBe(false);

    const { view, connect } = renderBridge();

    expect(canConnectWallet()).toBe(true);

    await connectWallet();
    expect(connect).toHaveBeenCalledOnce();

    view.unmount();
    expect(canConnectWallet()).toBe(false);
  });

  test('publishes the first connected wallet and clears it when it leaves', () => {
    const { view } = renderBridge({
      wallets: [{ address: WALLET, chainId: 'eip155:8453' }],
    });

    expect(getWallet()).toEqual({
      status: 'connected',
      address: WALLET,
      chainId: 8453,
      error: undefined,
    });

    view.rerender(
      <WalletBridge connect={() => undefined} disconnect={noop} ready walletsReady wallets={[]} />
    );

    expect(getWallet()).toEqual(DISCONNECTED);
  });

  test('waits for Privy before publishing an empty state', () => {
    publishWalletState({
      status: 'connected',
      address: WALLET,
      chainId: 8453,
      error: undefined,
    });

    const { view } = renderBridge({ ready: false });

    expect(getWallet().address).toBe(WALLET);

    view.rerender(
      <WalletBridge connect={() => undefined} disconnect={noop} ready walletsReady wallets={[]} />
    );

    expect(getWallet()).toEqual(DISCONNECTED);
  });

  test('delegates disconnect to the hosted connector', () => {
    const { disconnect } = renderBridge();

    disconnectWallet();

    expect(disconnect).toHaveBeenCalledOnce();
    expect(getWallet()).toEqual(DISCONNECTED);
  });
});
