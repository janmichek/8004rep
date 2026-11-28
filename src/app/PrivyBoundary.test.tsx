import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { PrivyBoundary } from './PrivyBoundary';

function Broken(): ReactNode {
  throw new Error('Privy failed to initialize');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PrivyBoundary', () => {
  test('renders children while Privy is healthy', () => {
    render(
      <PrivyBoundary fallback={<p>explorer fallback</p>}>
        <p>Privy tree</p>
      </PrivyBoundary>
    );

    expect(screen.getByText('Privy tree')).toBeTruthy();
    expect(screen.queryByText('explorer fallback')).toBeNull();
  });

  test('falls back to the plain app when Privy throws', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <PrivyBoundary fallback={<p>explorer fallback</p>}>
        <Broken />
      </PrivyBoundary>
    );

    expect(screen.getByText('explorer fallback')).toBeTruthy();
  });
});
