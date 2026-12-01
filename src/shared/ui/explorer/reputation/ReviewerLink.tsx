import { Link } from '@tanstack/react-router';
import { shortAddress } from '../../../lib/explorer';
import { AddressIdenticon } from '../../marks/AddressIdenticon';
import { Hint } from '../Hint';

export function ReviewerLink({ address, slug }: { address: string; slug: string }) {
  return (
    <Hint text={address} plain>
      <Link to="/reviewers/$slug/$address" params={{ slug, address }} className="address-mark mono">
        <AddressIdenticon address={address} />
        {shortAddress(address)}
      </Link>
    </Hint>
  );
}
