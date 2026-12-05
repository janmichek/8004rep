import { Hono } from 'hono';
import { reviewerQuerySchema } from '../../shared/schemas';
import type { ReviewerStore } from '../db/reviewerStore';

const CACHE_CONTROL = 'public, s-maxage=60, max-age=10, stale-while-revalidate=300';
const NO_STORE = 'no-store';

export function createReviewerRoutes(store: ReviewerStore): Hono {
  const routes = new Hono();

  routes.get('/reviewers', async (c) => {
    const query = reviewerQuerySchema.safeParse(c.req.query());

    if (!query.success) {
      c.header('cache-control', NO_STORE);

      return c.json({ error: 'Invalid reviewer query' }, 400);
    }

    try {
      const page = await store.listReviewers(query.data);
      c.header('cache-control', CACHE_CONTROL);

      return c.json(page);
    } catch (error) {
      console.error('GET /reviewers failed', error);
      c.header('cache-control', NO_STORE);

      return c.json({ error: 'Reviewers are unavailable' }, 503);
    }
  });

  return routes;
}
