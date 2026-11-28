import type { ReactNode } from 'react';

type RouterContent = { current: ReactNode };

/** Content the test router renders at its root route. */
export const routerContent: RouterContent = { current: null };
