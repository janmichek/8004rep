import { Hono } from 'hono';
import { feedbackQuerySchema } from '../../shared/schemas';
import type { FeedbackStore } from '../db/feedbackStore';

const CACHE_CONTROL = 'public, s-maxage=60, max-age=10, stale-while-revalidate=300';
const NO_STORE = 'no-store';

export function createFeedbackRoutes(store: FeedbackStore): Hono {
  const routes = new Hono();

  routes.get('/feedbacks', async (c) => {
    const query = feedbackQuerySchema.safeParse(c.req.query());

    if (!query.success) {
      c.header('cache-control', NO_STORE);

      return c.json({ error: 'Invalid feedback query' }, 400);
    }

    try {
      const page = await store.listFeedback(query.data);
      c.header('cache-control', CACHE_CONTROL);

      return c.json(page);
    } catch (error) {
      console.error('GET /feedbacks failed', error);
      c.header('cache-control', NO_STORE);

      return c.json({ error: 'Feedback is unavailable' }, 503);
    }
  });

  return routes;
}
