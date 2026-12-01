import { useState, type MouseEvent } from 'react';
import { toggleStar, useIsStarred, useWallet, type StarKind } from '../lib/explorer';
import { Hint } from './explorer/Hint';
import { SignInPrompt } from './wallet/SignInPrompt';

type Props = {
  kind: StarKind;
  chainId: number;
  id: string | bigint;
  label: string;
  image?: string | undefined;
  variant?: 'icon' | 'label' | undefined;
};

function titleFor(signedIn: boolean, on: boolean, label: string): string {
  if (!signedIn) return `Sign in to star ${label}`;

  if (on) return `Remove ${label} from starred`;

  return `Star ${label}`;
}

function shortTitle(signedIn: boolean, on: boolean): string {
  if (!signedIn) return 'Sign in to star';

  if (on) return 'Remove from starred';

  return 'Star';
}

function starClass(on: boolean, signedIn: boolean): string {
  let name = 'star-icon-btn';

  if (on) name += ' on';

  if (!signedIn) name += ' locked';

  return name;
}

function starLabelClass(on: boolean, signedIn: boolean): string {
  let name = 'filter-toggle star-toggle';

  if (on) name += ' on';

  if (!signedIn) name += ' locked';

  return name;
}

function isSignedIn(status: string, address: string | undefined): boolean {
  return status === 'connected' && address !== undefined;
}

export function StarButton({ kind, chainId, id, label, image, variant = 'label' }: Props) {
  const on = useIsStarred(kind, chainId, id);
  const wallet = useWallet();
  const signedIn = isSignedIn(wallet.status, wallet.address);
  const [prompt, setPrompt] = useState(false);
  const className = starClass(on, signedIn);
  const labelClassName = starLabelClass(on, signedIn);
  const tip = shortTitle(signedIn, on);

  function onToggle(event: MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
    event.preventDefault();

    if (!signedIn) {
      setPrompt(true);

      return;
    }

    if (image) toggleStar({ kind, chainId, id, label, image });
    else toggleStar({ kind, chainId, id, label });
  }

  const icon = (
    <Hint text={tip} plain>
      <button
        type="button"
        className={className}
        aria-pressed={on}
        aria-label={titleFor(signedIn, on, label)}
        onClick={onToggle}
      >
        ★
      </button>
    </Hint>
  );

  const text = (
    <Hint text={tip} plain>
      <button
        type="button"
        className={labelClassName}
        aria-pressed={on}
        aria-label={titleFor(signedIn, on, label)}
        onClick={onToggle}
      >
        <span aria-hidden="true">{on ? '★' : '☆'}</span> {on ? 'Starred' : 'Star'}
      </button>
    </Hint>
  );

  return (
    <>
      {variant === 'icon' ? icon : text}
      {prompt ? (
        <SignInPrompt
          title={`Sign in to star ${label}`}
          onClose={() => {
            setPrompt(false);
          }}
        />
      ) : null}
    </>
  );
}
