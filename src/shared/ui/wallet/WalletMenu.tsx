import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Wallet } from 'lucide-react';
import {
  chainById,
  connectWallet,
  disconnectWallet,
  refreshWallet,
  restoreWallet,
  shortAddress,
  useWallet,
} from '../../lib/explorer';
import { Hint } from '../explorer/Hint';
import { AddressIdenticon } from '../marks/AddressIdenticon';
import { useDismiss } from '../useDismiss';
import { WalletMenuPanel } from './WalletMenuPanel';

type Props = {
  /** Current route slug, used when the wallet is on a chain outside the catalog. */
  activeSlug: string;
};

export function WalletMenu({ activeSlug }: Props) {
  const wallet = useWallet();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void restoreWallet();

    function focus() {
      void refreshWallet();
    }

    window.addEventListener('focus', focus);

    return () => window.removeEventListener('focus', focus);
  }, []);

  useDismiss(root, open, () => setOpen(false));

  if (!wallet.address) {
    return (
      <Hint text={wallet.error ?? 'Connect a wallet'} plain>
        <button
          type="button"
          className="wallet-btn wallet-connect"
          aria-label="Connect wallet"
          disabled={wallet.status === 'connecting'}
          onClick={() => {
            void connectWallet();
          }}
        >
          <Wallet size={15} aria-hidden="true" />
          <span>{wallet.status === 'connecting' ? 'Connecting…' : 'Connect wallet'}</span>
        </button>
      </Hint>
    );
  }

  const chain = wallet.chainId === undefined ? undefined : chainById(wallet.chainId);
  const slug = chain?.slug ?? activeSlug;

  return (
    <div className="wallet-root" ref={root}>
      <button
        type="button"
        className={`wallet-btn wallet-chip${open ? ' open' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Wallet ${shortAddress(wallet.address)}`}
        onClick={() => setOpen((value) => !value)}
      >
        <AddressIdenticon address={wallet.address} size={20} />
        <span className="wallet-addr">{shortAddress(wallet.address)}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open ? (
        <WalletMenuPanel
          address={wallet.address}
          chainId={wallet.chainId}
          slug={slug}
          onClose={() => setOpen(false)}
          onDisconnect={() => {
            disconnectWallet();
            setOpen(false);
          }}
        />
      ) : null}
    </div>
  );
}
