-- Feedback counts are readable before scoring finishes, and the list
-- queries can use an index instead of sorting the whole table.

ALTER TABLE agents
  ADD COLUMN IF NOT EXISTS raw_feedback_count INTEGER NOT NULL DEFAULT 0;

UPDATE agents a
SET raw_feedback_count = counts.live
FROM (
  SELECT chain_id, token_id, COUNT(*)::int AS live
  FROM feedbacks
  WHERE NOT revoked
  GROUP BY chain_id, token_id
) counts
WHERE a.chain_id = counts.chain_id AND a.token_id = counts.token_id;

CREATE INDEX IF NOT EXISTS agents_registered_list_idx
  ON agents (registered_at DESC NULLS LAST, chain_id DESC, token_id DESC)
  WHERE burned = FALSE;

CREATE INDEX IF NOT EXISTS agents_chain_registered_idx
  ON agents (chain_id, registered_at DESC NULLS LAST, token_id DESC)
  WHERE burned = FALSE;

CREATE INDEX IF NOT EXISTS feedbacks_chain_feed_idx
  ON feedbacks (chain_id, created_at DESC, block_number DESC, log_index DESC);

CREATE INDEX IF NOT EXISTS agent_scores_score_list_idx
  ON agent_scores (score DESC NULLS LAST, chain_id DESC, token_id DESC);
