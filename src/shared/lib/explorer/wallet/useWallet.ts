import { useSyncExternalStore } from 'react';
import { getWallet, subscribeWallet, type WalletState } from './index';

const SERVER: WalletState = {
  status: 'disconnected',
  address: undefined,
  chainId: undefined,
  error: undefined,
};

export function useWallet(): WalletState {
  return useSyncExternalStore(subscribeWallet, getWallet, () => SERVER);
}
