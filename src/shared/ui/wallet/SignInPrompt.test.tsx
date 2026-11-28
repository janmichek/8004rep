import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { connectWallet, disconnectWallet } from '../../lib/explorer';
import { installWallet, removeWallet } from '../../../../test/fakeWallet';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { SignInPrompt } from './SignInPrompt';

beforeEach(() => {
  removeWallet();
  disconnectWallet();
});

describe('SignInPrompt', () => {
  test('explains the missing wallet and closes from the button', () => {
    const onClose = vi.fn();
    const view = renderWithProviders(<SignInPrompt onClose={onClose} />);
    view.rerender(<SignInPrompt onClose={onClose} title="Sign in to star a second time" />);

    expect(screen.getByRole('heading', { name: 'Sign in to star a second time' })).toBeTruthy();
    expect(screen.getByText(/No browser wallet detected/)).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Enter' });
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  test('closes on Escape and on a backdrop click, not on the dialog', () => {
    const onClose = vi.fn();
    const { container } = renderWithProviders(<SignInPrompt onClose={onClose} />);
    const backdrop = container.ownerDocument.querySelector('.dialog-backdrop');

    fireEvent.mouseDown(screen.getByRole('dialog'));
    expect(onClose).not.toHaveBeenCalled();

    if (backdrop) fireEvent.mouseDown(backdrop);
    expect(onClose).toHaveBeenCalledOnce();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  test('connects an injected wallet', async () => {
    const stub = installWallet();
    renderWithProviders(<SignInPrompt onClose={() => undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'Connect wallet' }));

    await waitFor(() => expect(stub.calls).toContain('eth_requestAccounts'));
  });

  test('shows a custom reason and a connection error', async () => {
    installWallet({ reject: true });
    await connectWallet();

    renderWithProviders(
      <SignInPrompt
        title="Sign in to follow"
        body="A wallet only proves the address."
        onClose={() => undefined}
      />
    );

    expect(screen.getByRole('heading', { name: 'Sign in to follow' })).toBeTruthy();
    expect(screen.getByText('A wallet only proves the address.')).toBeTruthy();
    expect(screen.getByText('Wallet connection was rejected')).toBeTruthy();
  });
});
