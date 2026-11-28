/** Runs `task` over `items` with at most `limit` calls in flight. */
export async function runBounded<T>(
  items: readonly T[],
  limit: number,
  task: (item: T) => Promise<void>
): Promise<void> {
  if (items.length === 0) return;

  const workers = Math.max(1, Math.min(limit, items.length));
  let next = 0;

  async function worker(): Promise<void> {
    while (next < items.length) {
      const index = next;
      next += 1;
      const item = items[index];

      if (item !== undefined) await task(item);
    }
  }

  const pending: Promise<void>[] = [];

  for (let index = 0; index < workers; index++) pending.push(worker());

  await Promise.all(pending);
}
