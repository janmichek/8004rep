import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { LogIn, X } from 'lucide-react';
import { connectWallet, hasInjectedWallet, useWallet } from '../../lib/explorer';

type Props = {
  title?: string | undefined;
  body?: string | undefined;
  onClose: () => void;
};

/**
 * Small sign-in dialog shared by every write-ish action (stars today). The app
 * stays read-only; signing in only proves which wallet owns the saved list.
 */
export function SignInPrompt({ title = 'Sign in to star', body, onClose }: Props) {
  const wallet = useWallet();
  const injected = hasInjectedWallet();

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }

    document.addEventListener('keydown', key);

    return () => document.removeEventListener('keydown', key);
  }, [onClose]);

  const dialog = (
    <div className="dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <div
        className="dialog signin-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button type="button" className="dialog-close" aria-label="Close" onClick={onClose}>
          <X size={16} />
        </button>
        <span className="dialog-icon" aria-hidden="true">
          <LogIn size={20} />
        </span>
        <h2 id="signin-title">{title}</h2>
        <p>
          {body ??
            'Connect a wallet so your stars are tied to an address. No transaction, no signature, no custody.'}
        </p>
        {wallet.error ? <p className="dialog-error">{wallet.error}</p> : null}
        {injected ? (
          <div className="dialog-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={wallet.status === 'connecting'}
              onClick={() => {
                void connectWallet();
              }}
            >
              {wallet.status === 'connecting' ? 'Connecting…' : 'Connect wallet'}
            </button>
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Not now
            </button>
          </div>
        ) : (
          <p className="dialog-hint">
            No browser wallet detected. Install MetaMask, Rabby or another EIP-1193 wallet, then
            reload this page.
          </p>
        )}
      </div>
    </div>
  );

  return createPortal(dialog, document.body);
}
