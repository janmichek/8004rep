import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { WALLET } from '../../../../test/fakeWallet';
import { renderWithRouter } from '../../../../test/renderWithRouter';
import { WalletMenuPanel } from './WalletMenuPanel';

describe('WalletMenuPanel', () => {
  test('lists the owner routes and the chain', async () => {
    const onClose = vi.fn();

    const onDisconnect = vi.fn();

    const view = await renderWithRouter(
      <WalletMenuPanel
        address={WALLET}
        chainId={8453}
        slug="base"
        onClose={onClose}
        onDisconnect={onDisconnect}
      />
    );

    view.rerenderRouter();

    expect(screen.getByText('Base')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'My agents' })).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'My reviews' })).toBeTruthy();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Starred' }));
    expect(onClose).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Disconnect' }));
    expect(onDisconnect).toHaveBeenCalledOnce();
  });

  test('closes from the owner and reviewer links', async () => {
    const onClose = vi.fn();

    await renderWithRouter(
      <WalletMenuPanel
        address={WALLET}
        chainId={8453}
        slug="base"
        onClose={onClose}
        onDisconnect={() => undefined}
      />
    );
    fireEvent.click(screen.getByRole('menuitem', { name: 'My agents' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  test('closes from the reviewer link', async () => {
    const onClose = vi.fn();

    await renderWithRouter(
      <WalletMenuPanel
        address={WALLET}
        chainId={undefined}
        slug="base"
        onClose={onClose}
        onDisconnect={() => undefined}
      />
    );
    fireEvent.click(screen.getByRole('menuitem', { name: 'My reviews' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  test('omits the chain when the wallet reports an unknown network', async () => {
    await renderWithRouter(
      <WalletMenuPanel
        address={WALLET}
        chainId={999_999}
        slug="base"
        onClose={() => undefined}
        onDisconnect={() => undefined}
      />
    );

    expect(screen.queryByText('Base')).toBeNull();
    expect(screen.getByText('Signed in')).toBeTruthy();
  });
});
