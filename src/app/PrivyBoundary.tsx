import { Component, type ErrorInfo, type ReactNode } from 'react';
import * as Sentry from '@sentry/react';

type Props = {
  fallback: ReactNode;
  children: ReactNode;
};

type State = {
  failed: boolean;
};

/**
 * A broken Privy app id (or a blocked SDK) must not blank the explorer. When
 * Privy throws, render the plain app so the injected wallet path still works.
 */
export class PrivyBoundary extends Component<Props, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    Sentry.captureReactException(error, { componentStack: info.componentStack ?? null });
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
