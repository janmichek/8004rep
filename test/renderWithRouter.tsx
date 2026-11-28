import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { cleanup, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach } from 'vitest';
import { RouterRoot } from './RouterRoot';
import { routerContent } from './routerContent';

afterEach(cleanup);

const rootRoute = createRootRoute({ component: RouterRoot });

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: Outlet,
});

const ownerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/owners/$slug/$address',
  component: Outlet,
});

const reviewerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reviewers/$slug/$address',
  component: Outlet,
});

const starredRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/starred',
  component: Outlet,
});

const docsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/docs',
  component: Outlet,
});

const agentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/agents/$slug',
  component: Outlet,
});

const networkRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/network/$slug',
  component: Outlet,
});

/** Render a router-bound component (wallet links, tooltips) at `/`. */
export async function renderWithRouter(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  routerContent.current = ui;

  const routeTree = rootRoute.addChildren([
    indexRoute,
    ownerRoute,
    reviewerRoute,
    starredRoute,
    docsRoute,
    agentsRoute,
    networkRoute,
  ]);

  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  });

  await router.load();

  const element = (
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );

  const result = render(element);

  return { ...result, rerenderRouter: () => result.rerender(element) };
}
