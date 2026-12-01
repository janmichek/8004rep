import { Link } from '@tanstack/react-router';
import { Bot, MessagesSquare, Star } from 'lucide-react';
import { chainById, shortAddress, useWallet } from '../../lib/explorer';
import { AddressIdenticon } from '../marks/AddressIdenticon';
import { Hint } from '../explorer/Hint';

type Props = {
  /** A real chain slug for the route; the wallet's chain wins when it is known. */
  slug: string;
};

/** A quiet signed-in strip so connected visitors see where their entities live. */
export function WalletScope({ slug }: Props) {
  const wallet = useWallet();

  if (!wallet.address) return null;

  const chain = wallet.chainId === undefined ? undefined : chainById(wallet.chainId);
  const target = chain?.slug ?? slug;

  return (
    <section className="wallet-scope" aria-label="Your wallet">
      <span className="wallet-scope-id">
        <AddressIdenticon address={wallet.address} size={20} />
        <b>Your wallet</b>
        <Hint text={wallet.address} plain>
          <code>{shortAddress(wallet.address)}</code>
        </Hint>
      </span>
      <nav className="wallet-scope-links">
        <Link to="/owners/$slug/$address" params={{ slug: target, address: wallet.address }}>
          <Bot size={14} aria-hidden="true" />
          My agents
        </Link>
        <Link to="/reviewers/$slug/$address" params={{ slug: target, address: wallet.address }}>
          <MessagesSquare size={14} aria-hidden="true" />
          My reviews
        </Link>
        <Link to="/starred">
          <Star size={14} aria-hidden="true" />
          Starred
        </Link>
      </nav>
    </section>
  );
}
