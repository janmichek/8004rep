import { PrivyProvider } from '@privy-io/react-auth';
import type { PrivyClientConfig } from '@privy-io/react-auth';
import { PrivyWalletBridge } from './PrivyWalletBridge';

const privyConfig = {
  appearance: {
    theme: 'dark',
    accentColor: '#22d3ee',
    landingHeader: 'Connect to repuscan',
    loginMessage: 'Use your wallet to tie stars, agents and reviews to one address.',
    showWalletLoginFirst: true,
  },
  loginMethods: ['wallet', 'email'],
  embeddedWallets: { ethereum: { createOnLogin: 'users-without-wallets' } },
} satisfies PrivyClientConfig;

type Props = {
  appId: string;
};

/**
 * The Privy context only feeds the wallet bridge; the explorer reads the store.
 * That keeps the provider out of the app tree, so a Privy failure cannot blank it.
 */
export function PrivyRoot({ appId }: Props) {
  return (
    <PrivyProvider appId={appId} config={privyConfig}>
      <PrivyWalletBridge />
    </PrivyProvider>
  );
}
