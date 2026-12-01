import { Link } from '@tanstack/react-router';
import { Bot, LogOut, MessagesSquare, Star } from 'lucide-react';
import type { Address } from 'viem';
import { chainById, shortAddress } from '../../lib/explorer';
import { ChainIcon } from '../marks/ChainIcon';
import { Hint } from '../explorer/Hint';

type Props = {
  address: Address;
  chainId: number | undefined;
  slug: string;
  onClose: () => void;
  onDisconnect: () => void;
};

export function WalletMenuPanel({ address, chainId, slug, onClose, onDisconnect }: Props) {
  const chain = chainId === undefined ? undefined : chainById(chainId);

  return (
    <div className="wallet-menu" role="menu">
      <div className="wallet-menu-head">
        <span className="wallet-menu-label">Signed in</span>
        <Hint text={address} plain>
          <code>{shortAddress(address)}</code>
        </Hint>
        {chain ? (
          <span className="wallet-chain">
            <ChainIcon chainId={chain.chainId} name={chain.name} size={14} />
            {chain.name}
          </span>
        ) : null}
      </div>
      <Link
        to="/owners/$slug/$address"
        params={{ slug, address }}
        role="menuitem"
        onClick={onClose}
      >
        <Bot size={15} aria-hidden="true" />
        My agents
      </Link>
      <Link
        to="/reviewers/$slug/$address"
        params={{ slug, address }}
        role="menuitem"
        onClick={onClose}
      >
        <MessagesSquare size={15} aria-hidden="true" />
        My reviews
      </Link>
      <Link to="/starred" role="menuitem" onClick={onClose}>
        <Star size={15} aria-hidden="true" />
        Starred
      </Link>
      <button type="button" role="menuitem" className="wallet-disconnect" onClick={onDisconnect}>
        <LogOut size={15} aria-hidden="true" />
        Disconnect
      </button>
    </div>
  );
}
