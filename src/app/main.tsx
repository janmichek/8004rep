import * as Sentry from '@sentry/react';
import React from 'react';
import ReactDOM from 'react-dom/client';
import type { RootOptions } from 'react-dom/client';
import '../shared/lib/explorer/classic.css';
import { App } from './App';
import { PrivyBoundary } from './PrivyBoundary';

// Without a DSN (local dev, tests) Sentry stays off
const dsn = import.meta.env['VITE_SENTRY_DSN'];

if (dsn !== undefined && dsn !== '') {
  Sentry.init({ dsn, environment: import.meta.env['MODE'] });
}

// Without a Privy app id the app falls back to an injected EIP-1193 wallet.
const privyAppId = import.meta.env['VITE_PRIVY_APP_ID']?.trim();

// React 19 does not rethrow render errors to window.onerror, so report them from the root hooks.
// The parameter types come from React, which reports whatever was thrown.
const reportError: NonNullable<RootOptions['onUncaughtError']> = (error, info) => {
  Sentry.captureReactException(error, { componentStack: info.componentStack ?? null });
};

const container = document.getElementById('root');

if (container === null) {
  throw new Error('Missing #root element');
}

const root = ReactDOM.createRoot(container, {
  onUncaughtError: reportError,
  onCaughtError: reportError,
  onRecoverableError: reportError,
});

function renderRoot(privy: React.ReactNode) {
  root.render(
    <React.StrictMode>
      <PrivyBoundary fallback={null}>{privy}</PrivyBoundary>
      <App />
    </React.StrictMode>
  );
}

// The explorer renders immediately; Privy loads on demand and joins as a sibling
// so builds without an app id do not carry the SDK and a Privy failure is isolated.
renderRoot(null);

if (privyAppId !== undefined && privyAppId !== '') {
  void import('./PrivyRoot')
    .then(({ PrivyRoot }) => {
      renderRoot(<PrivyRoot appId={privyAppId} />);
    })
    .catch((error: Error) => {
      Sentry.captureException(error);
    });
}
