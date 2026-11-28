import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { installWallet, removeWallet, WALLET } from '../../../../../test/fakeWallet';
import {
  canConnectWallet,
  connectWallet,
  disconnectWallet,
  getWallet,
  publishConnectedWallet,
  publishWalletState,
  refreshWallet,
  registerWalletConnector,
  restoreWallet,
  subscribeWallet,
  walletChainId,
  type WalletConnector,
} from './index';

let unregister: (() => void) | undefined;

function hosted(): WalletConnector {
  const connector: WalletConnector = {
    connect: vi.fn(),
    disconnect: vi.fn(async () => undefined),
  };

  unregister = registerWalletConnector(connector);

  return connector;
}

beforeEach(() => {
  localStorage.clear();
  removeWallet();
  disconnectWallet();
});

afterEach(() => {
  unregister?.();
  unregister = undefined;
});

describe('wallet store', () => {
  test('falls back to the injected provider when nothing is hosted', async () => {
    expect(canConnectWallet()).toBe(false);

    await connectWallet();

    expect(getWallet().error).toBe('No browser wallet detected');
  });

  test('connects and restores an injected wallet', async () => {
    const stub = installWallet();

    expect(canConnectWallet()).toBe(true);

    await connectWallet();

    expect(getWallet()).toEqual({
      status: 'connected',
      address: WALLET,
      chainId: 8453,
      error: undefined,
    });

    publishWalletState({
      status: 'disconnected',
      address: undefined,
      chainId: undefined,
      error: undefined,
    });

    await restoreWallet();

    expect(stub.calls).toContain('eth_accounts');
    expect(getWallet().status).toBe('connected');
  });

  test('delegates connect and disconnect to the hosted connector', async () => {
    const connector = hosted();

    expect(canConnectWallet()).toBe(true);

    await connectWallet();
    publishConnectedWallet(WALLET, 'eip155:8453');

    expect(connector.connect).toHaveBeenCalledOnce();
    expect(getWallet().address).toBe(WALLET);
    expect(getWallet().chainId).toBe(8453);

    disconnectWallet();

    expect(connector.disconnect).toHaveBeenCalledOnce();
    expect(getWallet()).toEqual({
      status: 'disconnected',
      address: undefined,
      chainId: undefined,
      error: undefined,
    });
  });

  test('keeps the hosted state authoritative on restore and focus', async () => {
    hosted();
    const stub = installWallet();

    await restoreWallet();
    publishConnectedWallet(WALLET, 'eip155:8453');
    await refreshWallet();

    expect(stub.calls).toEqual([]);
    expect(getWallet().address).toBe(WALLET);
  });

  test('ignores malformed hosted addresses', () => {
    hosted();

    publishConnectedWallet('not-an-address', 'eip155:8453');

    expect(getWallet().status).toBe('disconnected');
  });

  test('only notifies subscribers when the wallet state changes', () => {
    const listener = vi.fn();
    const stop = subscribeWallet(listener);

    const next = {
      status: 'connected' as const,
      address: WALLET,
      chainId: 8453,
      error: undefined,
    };

    publishWalletState(next);
    publishWalletState({ ...next });
    stop();
    publishWalletState({
      status: 'disconnected',
      address: undefined,
      chainId: undefined,
      error: undefined,
    });

    expect(listener).toHaveBeenCalledOnce();
  });

  test('returns to the injected fallback when the hosted connector unregisters', () => {
    hosted();

    expect(canConnectWallet()).toBe(true);

    unregister?.();
    unregister = undefined;

    expect(canConnectWallet()).toBe(false);
  });
});

describe('walletChainId', () => {
  test('reads CAIP-2 chain references', () => {
    expect(walletChainId('eip155:8453')).toBe(8453);
    expect(walletChainId('eip155:1')).toBe(1);
    expect(walletChainId(8453)).toBe(8453);
  });

  test('rejects unsupported references', () => {
    expect(walletChainId(undefined)).toBeUndefined();
    expect(walletChainId('solana:mainnet')).toBeUndefined();
    expect(walletChainId('eip155:')).toBeUndefined();
    expect(walletChainId(Number.NaN)).toBeUndefined();
  });
});
