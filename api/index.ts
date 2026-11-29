import { getRequestListener } from '@hono/node-server';
import type { AgentPage } from '../shared/schemas';
import { createApp } from '../server/app';
import { createTtlCache } from '../server/cache';

// Preview and production deployments run the API as a Vercel Node.js Function.
// A warm instance keeps owned list pages for a minute; the CDN holds them longer.
export const config = { runtime: 'nodejs' };

const app = createApp({
  agentCache: createTtlCache<AgentPage>(60_000, 500, Date.now),
});

export default getRequestListener(app.fetch);
