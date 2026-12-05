import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test } from 'vitest';
import { connectWallet, disconnectWallet } from '../../lib/explorer';
import { installWallet, removeWallet, WALLET } from '../../../../test/fakeWallet';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { renderWithRouter } from '../../../../test/renderWithRouter';
import { WalletMenu } from './WalletMenu';

beforeEach(() => {
  removeWallet();
  disconnectWallet();
  localStorage.removeItem('repuscan:wallet-off');
});

describe('WalletMenu', () => {
  test('reports a missing provider after a connect attempt', async () => {
    renderWithProviders(<WalletMenu activeSlug="base" />);

    const button = screen.getByRole('button', { name: 'Connect wallet' });
    fireEvent.click(button);
    fireEvent.focus(button);

    await waitFor(() => {
      expect(screen.getByRole('tooltip').textContent).toBe('No browser wallet detected');
    });
  });

  test('restores a wallet, opens the menu and disconnects', async () => {
    installWallet();
    await renderWithRouter(<WalletMenu activeSlug="base" />);

    const chip = await screen.findByRole('button', { name: `Wallet ${WALLET.slice(0, 6)}…0806` });
    fireEvent.click(chip);
    fireEvent.click(chip);
    fireEvent.click(chip);

    expect(screen.getByText('Base')).toBeTruthy();
    expect(screen.getByRole('menuitem', { name: 'My agents' })).toBeTruthy();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Starred' }));
    fireEvent.click(screen.getByRole('button', { name: /Wallet/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Disconnect' }));

    expect(await screen.findByRole('button', { name: 'Connect wallet' })).toBeTruthy();
  });

  test('refreshes the account on focus and falls back for unknown chains', async () => {
    installWallet();
    await renderWithRouter(<WalletMenu activeSlug="base" />);
    await screen.findByRole('button', { name: /Wallet/ });

    const next = '0x1111111111111111111111111111111111111111';
    installWallet({ accounts: [next], chainId: '0x270f' });
    fireEvent.focus(window);

    const chip = await screen.findByRole('button', { name: `Wallet ${next.slice(0, 6)}…1111` });
    fireEvent.click(chip);

    expect(screen.queryByText('Base')).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'My agents' })).toBeTruthy();
  });

  test('swaps the account while the menu is open', async () => {
    installWallet();
    await renderWithRouter(<WalletMenu activeSlug="base" />);
    fireEvent.click(await screen.findByRole('button', { name: /Wallet/ }));

    const next = '0x1111111111111111111111111111111111111111';
    installWallet({ accounts: [next] });
    await connectWallet();

    expect(await screen.findByRole('menuitem', { name: 'My agents' })).toBeTruthy();
  });

  test('closes the menu with Escape', async () => {
    installWallet();
    await renderWithRouter(<WalletMenu activeSlug="base" />);

    fireEvent.click(await screen.findByRole('button', { name: /Wallet/ }));
    expect(screen.getByRole('menu')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  test('uses the route slug when the wallet reports no chain', async () => {
    installWallet({ noChain: true });
    await renderWithRouter(<WalletMenu activeSlug="base" />);

    fireEvent.click(await screen.findByRole('button', { name: /Wallet/ }));

    expect(screen.getByRole('menuitem', { name: 'My agents' })).toBeTruthy();
    expect(screen.queryByText('Base')).toBeNull();
  });

  test('does not auto-restore after an explicit disconnect, but connects on demand', async () => {
    installWallet();
    disconnectWallet();

    renderWithProviders(<WalletMenu activeSlug="base" />);
    expect(screen.queryByRole('button', { name: /Wallet/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Connect wallet' }));

    expect(await screen.findByRole('button', { name: /Wallet/ })).toBeTruthy();
  });
});
