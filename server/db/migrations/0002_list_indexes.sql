-- Indexes for the API-backed list pages.

-- Newest feedback across one chain or a whole environment, in feed order.
CREATE INDEX IF NOT EXISTS feedbacks_feed_idx
  ON feedbacks (created_at DESC, block_number DESC, log_index DESC, chain_id DESC);

-- The newest agents of a chain for the owners window; partial so the index
-- only holds rows the owners query can use.
CREATE INDEX IF NOT EXISTS agents_window_idx
  ON agents (chain_id, registered_at DESC NULLS LAST, token_id DESC)
  WHERE burned = FALSE AND owner IS NOT NULL;
