import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test } from 'vitest';
import { connectWallet, disconnectWallet } from '../../lib/explorer';
import { installWallet, removeWallet } from '../../../../test/fakeWallet';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { renderWithRouter } from '../../../../test/renderWithRouter';
import { WalletScope } from './WalletScope';

beforeEach(() => {
  removeWallet();
  disconnectWallet();
});

describe('WalletScope', () => {
  test('renders nothing while signed out', () => {
    const { container } = renderWithProviders(<WalletScope slug="base" />);

    expect(container.textContent).toBe('');
  });

  test('links to each entity area', async () => {
    installWallet();
    await connectWallet();

    const first = await renderWithRouter(<WalletScope slug="base" />);
    fireEvent.click(screen.getByRole('link', { name: /My agents/ }));
    first.unmount();

    const second = await renderWithRouter(<WalletScope slug="base" />);
    fireEvent.click(screen.getByRole('link', { name: /My reviews/ }));
    second.unmount();

    await renderWithRouter(<WalletScope slug="base" />);
    fireEvent.click(screen.getByRole('link', { name: /Starred/ }));
    expect(screen.getByText('Your wallet')).toBeTruthy();
  });

  test('updates when the wallet account changes', async () => {
    installWallet();
    await connectWallet();
    await renderWithRouter(<WalletScope slug="base" />);

    const next = '0x1111111111111111111111111111111111111111';
    installWallet({ accounts: [next] });
    await connectWallet();

    expect(await screen.findByText('0x1111…1111')).toBeTruthy();
  });

  test('shows the connected wallet and entity links', async () => {
    installWallet();
    await connectWallet();

    const view = await renderWithRouter(<WalletScope slug="base" />);
    view.rerenderRouter();

    expect(screen.getByText('Your wallet')).toBeTruthy();
    expect(screen.getByRole('link', { name: /My agents/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /My reviews/ })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Starred/ })).toBeTruthy();
  });
});
