/** A decimal path segment, or null when it cannot name a chain or token. */
export function chainIdOf(raw: string | undefined): number | null {
  return raw !== undefined && /^\d+$/.test(raw) ? Number(raw) : null;
}

/** A decimal token id, or null when the path segment is not one. */
export function tokenIdOf(raw: string | undefined): string | null {
  return raw !== undefined && /^\d+$/.test(raw) ? raw : null;
}
