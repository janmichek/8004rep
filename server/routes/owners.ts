import { Hono } from 'hono';
import { ownerDirectoryQuerySchema, ownerQuerySchema } from '../../shared/schemas';
import type { OwnerStore } from '../db/ownerStore';

const CACHE_CONTROL = 'public, s-maxage=60, max-age=10, stale-while-revalidate=300';
const NO_STORE = 'no-store';

export function createOwnerRoutes(store: OwnerStore): Hono {
  const routes = new Hono();

  routes.get('/owners', async (c) => {
    const query = ownerQuerySchema.safeParse(c.req.query());

    if (!query.success) {
      c.header('cache-control', NO_STORE);

      return c.json({ error: 'Invalid owner query' }, 400);
    }

    try {
      const directory = await store.listOwners(query.data);
      c.header('cache-control', CACHE_CONTROL);

      return c.json(directory);
    } catch (error) {
      console.error('GET /owners failed', error);
      c.header('cache-control', NO_STORE);

      return c.json({ error: 'Owners are unavailable' }, 503);
    }
  });

  routes.get('/owners/directory', async (c) => {
    const query = ownerDirectoryQuerySchema.safeParse(c.req.query());

    if (!query.success) {
      c.header('cache-control', NO_STORE);

      return c.json({ error: 'Invalid owner directory query' }, 400);
    }

    try {
      const directory = await store.listOwnerDirectory(query.data);
      c.header('cache-control', CACHE_CONTROL);

      return c.json(directory);
    } catch (error) {
      console.error('GET /owners/directory failed', error);
      c.header('cache-control', NO_STORE);

      return c.json({ error: 'Owners are unavailable' }, 503);
    }
  });

  return routes;
}
