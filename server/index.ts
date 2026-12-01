import { serveStatic } from 'hono/bun';
import type { AgentPage } from '../shared/schemas';
import { createApp } from './app';
import { createTtlCache } from './cache';
import { createSql } from './db/client';
import { migrateFromDisk } from './db/migrations';

const AGENT_CACHE_TTL_MS = 60_000;
const AGENT_CACHE_MAX_ENTRIES = 500;

const databaseUrl = process.env['DATABASE_URL']?.trim();

if (databaseUrl) {
  const db = createSql(databaseUrl);
  await migrateFromDisk(db);
  await db.close();
}

const app = createApp({
  agentCache: createTtlCache<AgentPage>(AGENT_CACHE_TTL_MS, AGENT_CACHE_MAX_ENTRIES, Date.now),
});

// Serve the production React build from this same server so
// one Docker container handles both API and UI on :3001.
app.use('*', serveStatic({ root: './build' }));

app.get('*', serveStatic({ path: './build/index.html' }));

// Keep the connection open past an upstream metadata fetch so a slow host
// becomes a 502 instead of a dropped socket.
export default { port: 3001, idleTimeout: 30, fetch: app.fetch };
