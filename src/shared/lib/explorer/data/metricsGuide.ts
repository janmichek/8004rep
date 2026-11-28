/**
 * The vocabulary of the explorer. Every entry has a stable `id` so a number in
 * the app can link back to the paragraph that defines it:
 *   { name: 'docs', hash: `#${id}` }
 * Keep ids stable; they are part of the page's addresses.
 */

import { MASS_OWNER_AGENTS, PORTFOLIO_OWNER_AGENTS } from './ownerScale';

export type GuideMetric = {
  /** Stable anchor id. Never rename without keeping the old one as an alias. */
  id: string;
  name: string;
  /** One sentence a reader can stop at. */
  summary: string;
  /** The exact rule, threshold or formula when there is one. */
  rule?: string;
  /** The number, chip or panel in the app that uses it. */
  where?: string;
  /** The honest limit of the metric. */
  caveat?: string;
};

export type GuideGroup = {
  id: string;
  title: string;
  intro: string;
  metrics: GuideMetric[];
};

export const METRIC_GROUPS: GuideGroup[] = [
  {
    id: 'reading',
    title: 'Reading feedback',
    intro:
      'ERC-8004 stores a bare integer for every feedback row. The same registry carries star ratings, uptime percentages, pass flags and revenue figures. Everything starts by deciding what a value means.',
    metrics: [
      {
        id: 'feedback-row',
        name: 'Feedback row',
        summary:
          'One review written to an agent’s reputation registry: a client address, an integer value, optional tags, an optional endpoint and date.',
        rule: 'Rows are read from the registry over RPC or from the agent0 subgraph. The author can revoke a row later; the revocation is kept and shown.',
        where: 'Feedback tab, and the rows behind every score.',
      },
      {
        id: 'rating-only',
        name: 'Ratings only',
        summary:
          'Only rows that express a judgement of quality enter the score. Outcomes, telemetry and quantities are displayed but never averaged into it.',
        rule: 'Kinds: rating (starred, quality, trust, review…) is scored. outcome (pass, paid, dispute…), telemetry (uptime, latency, success rate…) and metric (revenue, volume, win rate…) are listed only.',
        where:
          '“What counts” on the Methods tab; the rating/outcome/telemetry tiles on the Overview tab.',
        caveat: 'A tag this explorer does not recognise is treated as “other” and is never scored.',
      },
      {
        id: 'scale',
        name: 'Inferred rating scale',
        summary:
          'A rating is read on the scale its tag actually uses, then normalised to 0–100. Five stars is not five out of one hundred.',
        rule: 'The scale is inferred from the observed values: 0/1 (binary only when both outcomes appear), 0–1, 0–5, 0–10 or 0–100, or a signed ±1/±5/±10/±100 span. A reviewer needs five or more values on a tag and must cover at least half of the narrower span before its own scale overrides the tag’s. A repeated low value is read on the narrowest non-binary scale (1 → 20/100, never 100/100). Values outside the inferred scale are listed but not scored.',
        where: 'Rating values chart on the Overview tab; “off-scale” counts in the Methods tab.',
      },
      {
        id: 'rating-unit',
        name: 'Rating unit',
        summary:
          'One reviewer’s ratings of one tag in one 30-day window collapse to a single value, so repetition inside a month cannot multiply a voice.',
        rule: 'Unit value = median of the row ratings in the unit. Unit window = 30 days. Rows without a date form an “undated” unit.',
        where: '“From rows to voices” on the Methods tab; the downloadable inputs JSON.',
      },
      {
        id: 'half-life',
        name: 'Time decay',
        summary: 'Older units count less. A unit’s weight halves every 90 days.',
        rule: 'time = 2^(−ageDays / 90), where age is measured from the wall clock to the median timestamp of the unit’s rows. An abandoned agent therefore decays even if its last review is the newest row it has.',
        where: 'Methods tab parameters; wallet weights in the inputs JSON.',
      },
      {
        id: 'wallet-vote',
        name: 'One wallet, one vote',
        summary:
          'A wallet’s weight is the sum of its unit weights, capped at 1. No wallet can ever hold more than one full vote.',
        rule: 'wallet weight = min(1, Σ unit.time). Wallet value = median of its unit values. Self-reviews and revoked rows are excluded before this step.',
        where: 'Reviewers tab; “wallets” in the funnel.',
      },
    ],
  },
  {
    id: 'score',
    title: 'The filtered score',
    intro:
      'The headline number is a Bayesian average of one vote per independent wallet, with a neutral prior. It is deliberately conservative when evidence is thin.',
    metrics: [
      {
        id: 'filtered-score',
        name: 'Filtered score',
        summary:
          'A 0–100 quality score built from rating rows only, with each independent wallet contributing at most one vote.',
        rule: 'score = (α₀·μ₀ + Σ W_c·r̄_c) / (α₀ + Σ W_c), scaled to 0–100. W_c is the capped wallet weight and r̄_c the wallet’s median rating.',
        where: 'First tile of the Reputation panel; “Filtered score” on the Methods tab.',
      },
      {
        id: 'prior',
        name: 'Neutral prior',
        summary:
          'The score starts as if three unverified wallets had each rated 50/100, so a handful of reviews cannot claim certainty.',
        rule: 'α₀ = 3 wallets at μ₀ = 0.5 (50/100). Its pull fades as real weight accumulates.',
        where: 'Methods tab parameters; “largest influence” uses the prior too.',
      },
      {
        id: 'interval',
        name: '80% interval',
        summary: 'The plausible range of the score given the evidence, from a Beta posterior.',
        rule: 'Beta(α, β) with α = α₀·μ₀ + Σ W_c·r̄_c and β = α₀·(1−μ₀) + Σ W_c·(1−r̄_c); the interval runs from the 10th to the 90th percentile.',
        where: 'Second line of the Filtered score tile and the Methods tab.',
      },
      {
        id: 'confidence',
        name: 'Confidence',
        summary: 'How much evidence stands behind the score: low, medium or high.',
        rule: 'low = under 3 full votes or under 3 wallets. high = 10+ full votes, 5+ effective voices and no wallet holding 30% of the weight. medium = everything in between.',
        where: 'Confidence tile; the word next to the score.',
        caveat:
          'Confidence measures quantity and concentration, not honesty. Ten colluding wallets can produce “high”.',
      },
      {
        id: 'unrated',
        name: 'Unrated',
        summary:
          'No rating rows fit any scale. Telemetry and outcomes are shown, but no score is invented.',
        rule: 'Shown when the agent has zero rating units. Reasons may include out-of-scale values or only non-rating tags.',
        where: 'Filtered score tile, Methods tab and the reputation headline.',
      },
    ],
  },
  {
    id: 'context',
    title: 'Context around the score',
    intro:
      'These signals sit next to the score without changing it. They answer “what kind of registration is this?” rather than “how good is it?”, so a complete profile cannot buy a reputation and a missing one cannot erase it.',
    metrics: [
      {
        id: 'registration-completeness',
        name: 'Registration completeness',
        summary:
          'Four checkable parts of the registration file: name, description, services and version.',
        rule: 'Name is non-empty; description is 40+ characters; every advertised service endpoint is http(s) or ipfs; version is present. Passed fields are shown on the Identity tab.',
        where: 'Identity tab, Registration panel.',
        caveat:
          'Complete metadata is easy to generate. It says the file is usable, not that the agent is honest or alive.',
      },
      {
        id: 'owner-scale',
        name: 'Owner scale',
        summary: 'How many agents one owner holds on the chain, as an icon chip.',
        rule: `1 is a single agent, 2–9 few agents, ${PORTFOLIO_OWNER_AGENTS}–${MASS_OWNER_AGENTS - 1} a portfolio owner, ${MASS_OWNER_AGENTS}+ a mass registrant. The count comes from the identity registry’s balanceOf.`,
        where: 'Agent Identity tab, Owners table, owner page.',
        caveat:
          'Platforms and marketplaces legitimately run many agents. A high count is context for the reader, not proof of spam, and it never changes the filtered score.',
      },
      {
        id: 'metadata-clone',
        name: 'Metadata clone',
        summary: 'Agents whose registration text is near-identical.',
        rule: 'Tokens from name, description, services and trust models; two agents are linked at Jaccard similarity ≥ 0.8. Groups are the connected components.',
        where: 'Owner page, Registration clones panel.',
        caveat:
          'A shared template is normal for a platform. Identical files from unrelated owners are the interesting case; this panel only sees the owner page’s current agents.',
      },
      {
        id: 'liveness',
        name: 'Endpoint liveness',
        summary: 'Whether an advertised service answers at all.',
        rule: 'A user-triggered GET through the API reports status, time to headers and content type. Redirects are followed up to three hops, every hop checked against private hosts; the body is cancelled.',
        where: 'Identity tab, Check button next to each service.',
        caveat:
          'A 200 means the endpoint answered, not that it works. The probe does not call the service or validate its response body.',
      },
      {
        id: 'content-hash',
        name: 'Evidence hash',
        summary: 'A SHA-256 over the exact inputs behind the score.',
        rule: 'The downloaded JSON carries a contentHash block. Hash the canonical JSON (sorted keys, no whitespace) of the same object with contentHash removed to reproduce it.',
        where: 'Methods tab, Download inputs (JSON).',
        caveat:
          'The hash proves the file was not edited after download. It does not prove the on-chain rows were honest.',
      },
      {
        id: 'calibration',
        name: 'Calibration',
        summary: 'How much the ranking moves when the score parameters change.',
        rule: 'Runs the same agents under seven parameter sets and reports tier counts plus Spearman rank correlation against the current defaults. `bun run calibrate [export.json]`.',
        where: 'Docs calibration section; `bun run calibrate`.',
        caveat:
          'The bundled demo is synthetic and shows the method. Run it on a real export before treating a threshold as stable.',
      },
    ],
  },
  {
    id: 'resistance',
    title: 'Concentration and resistance to faking',
    intro:
      'A score is only as good as the independence of the wallets behind it. These metrics show how concentrated the weight is and what it would cost to move the number.',
    metrics: [
      {
        id: 'effective-voices',
        name: 'Effective voices',
        summary:
          'How many equally weighted wallets the result is worth, regardless of how many wallets exist.',
        rule: '1 / HHI over wallet weights, where HHI = Σ (weight_c / Σ weights)². 1 means one wallet holds everything.',
        where: 'Methods tab; Confidence tile tooltip; network suspect list.',
      },
      {
        id: 'top-shares',
        name: 'Top wallet / top three',
        summary: 'The share of total weight held by the largest wallet and by the three largest.',
        rule: 'Computed after the per-wallet cap. A high top share means the score is one voice’s opinion.',
        where: 'Methods tab shape metrics.',
      },
      {
        id: 'max-influence',
        name: 'Largest influence',
        summary: 'The biggest single-wallet share of the prior plus all weights.',
        rule: 'max(weight_c) / (α₀ + Σ weights). With no reviews the prior alone is 50%; a single full vote moves it to 1/4 = 25%.',
        where: 'Methods tab shape metrics.',
      },
      {
        id: 'inflation',
        name: 'Inflation gap',
        summary:
          'The raw rating mean minus the filtered score. A large positive gap means the rules removed weight the raw average counts in full.',
        rule: 'inflation = rawRatings − filtered score. Only rating rows enter rawRatings, so this is not the same as the registry’s all-row average.',
        where: 'Methods tab alternative tiles; “vs filtered” in the Raw on-chain tile.',
      },
      {
        id: 'cost-to-fake',
        name: 'Cost to fake',
        summary:
          'How many fresh, unlinked wallets would be needed to force the score to 90/100, assuming none can be connected to each other.',
        rule: 'ceil(((α₀ + Σ W) · (0.9 − score)) / (1 − 0.9)). Each wallet also costs its feedback fee and a funding path.',
        where: 'Methods tab alternative tiles.',
        caveat:
          'This is a lower bound on effort, not a prediction. Wallets that share a funder are exposed on the Reviewers tab.',
      },
    ],
  },
  {
    id: 'row-rules',
    title: 'Rules applied to a review',
    intro:
      'Each rule lowers a row’s authenticity weight or removes it from the scored set. Authenticity weight is a pattern signal, not the Filtered score’s unit weight; the Feedback tab shows both the flag and whether the row was scored.',
    metrics: [
      {
        id: 'revoked',
        name: 'Revoked',
        summary: 'The author withdrew the review. It counts nowhere.',
        where: 'Everywhere; a revoked row stays visible in the feedback log.',
      },
      {
        id: 'self-review',
        name: 'Self-review',
        summary: 'The client is the agent owner or the agent wallet. Weight 0.',
        where: 'Self signal; Feedback tab.',
      },
      {
        id: 'duplicate',
        name: 'Duplicate',
        summary:
          'The same client repeats a (value, tag1, tag2, endpoint) combination. The newest repeat is kept; the older one weighs 0.',
        where: 'Feedback tab authenticity column.',
      },
      {
        id: 'burst',
        name: 'Burst',
        summary:
          'More than two reviews from one client inside 24 hours. Weight is reduced exponentially.',
        rule: 'weight × exp(−(N−2)), where N is the number of rows in the 24-hour window.',
        where: 'Feedback tab; “Discount bursts” in the score waterfall.',
      },
      {
        id: 'monotonous',
        name: 'Monotonous',
        summary:
          'A client left three or more reviews and every one has the same value. Weight × 0.4.',
        where: 'Feedback tab; reviewer “rubber stamp” label.',
      },
      {
        id: 'hyperactive',
        name: 'Hyperactive',
        summary: 'A client left more than five reviews on this agent. Weight × 0.7.',
        where: 'Feedback tab.',
      },
      {
        id: 'outlier',
        name: 'Outlier',
        summary:
          'A value far from the agent’s median. The row is flagged but its weight is not changed by this rule.',
        rule: 'Robust z = (value − median) / (1.4826 · MAD), flagged beyond ±3.5.',
        where: 'Feedback tab; “values far from the median” signal.',
      },
      {
        id: 'off-scale',
        name: 'Off-scale',
        summary:
          'A rating value outside the scale inferred for its tag. It is listed but not scored.',
        where: 'Feedback tab; “off-scale” signal; Methods tab.',
      },
      {
        id: 'unlisted-endpoint',
        name: 'Unlisted endpoint',
        summary:
          'The row names a service endpoint that the agent’s registration file does not advertise. It stays visible as a warning.',
        where: 'Feedback tab; coverage row; signal.',
      },
    ],
  },
  {
    id: 'reviewer-labels',
    title: 'Reviewer labels',
    intro:
      'These describe habits across all of a reviewer’s reviews, not one row. They are computed from the reviewer’s full feedback history.',
    metrics: [
      {
        id: 'rubber-stamp',
        name: 'Rubber stamp',
        summary: 'Five or more reviews and at least 90% of them carry the same value.',
        where: 'Reviewers tab; network suspects.',
      },
      {
        id: 'single-agent',
        name: 'One agent only',
        summary: 'Three or more reviews, all on the same agent.',
        where: 'Reviewers tab.',
      },
      {
        id: 'bulk-writer',
        name: 'Bulk writer',
        summary: 'Ten or more reviews inside one 24-hour window.',
        where: 'Reviewers tab; network suspects.',
      },
      {
        id: 'mass-reviewer',
        name: 'Mass reviewer',
        summary: 'Rated ten or more different agents.',
        where: 'Reviewers tab; network suspects.',
      },
      {
        id: 'harsh',
        name: 'Harsh',
        summary: 'Five or more reviews averaging 30 or less.',
        where: 'Reviewers tab; network suspects.',
      },
    ],
  },
  {
    id: 'signals',
    title: 'Signals, evidence and comparison',
    intro:
      'Beyond the score, the explorer shows the checks a human would make: who paid, what was rated, whether the agent answers, and what another indexer reports.',
    metrics: [
      {
        id: 'risk-level',
        name: 'Risk level',
        summary:
          'The worst level among the signals on the Overview tab: high, warn, info or clean.',
        rule: 'Signals include self-reviews, one wallet holding half or more of the reviews, a single reviewer swinging the rating average, a mostly-unscored record, surges, revocations, a recent rating decline, off-scale values, rating outliers, unlisted endpoints and undated rows.',
        where: 'Risk tile; Overview “What stands out”.',
      },
      {
        id: 'coverage',
        name: 'Coverage',
        summary: 'How many reviews carry a date, a transaction, a feedback file and an endpoint.',
        where: 'Evidence panel on the Overview tab.',
        caveat:
          'Coverage is about verifiability, not quality. A review can be fully documented and still be paid for.',
      },
      {
        id: 'evidence-ladder',
        name: 'Evidence ladder',
        summary: 'Each non-revoked review is grouped by the strongest evidence it carries.',
        rule: 'Feedback file (a URI to a comment, task or payment proof) > says what was rated (a tag or endpoint) > bare value.',
        where: 'Evidence panel on the Overview tab.',
      },
      {
        id: 'responsiveness',
        name: 'Responsiveness',
        summary: 'How often a low rating gets an answer, how fast, and from whom.',
        rule: 'Low ratings are ratings at or below half of their scale. Responses from the owner or agent wallet are counted separately from third-party replies; median lag is in days.',
        where: 'Methods tab.',
      },
      {
        id: 'telemetry',
        name: 'Telemetry',
        summary:
          'Non-rating measurements such as uptime, latency or success rate: is the service up, not is it good.',
        rule: 'Grouped by tag with row count, wallet count, latest value and median. Never averaged into the score.',
        where: 'Overview tab telemetry table.',
      },
      {
        id: 'raw-onchain',
        name: 'Raw on-chain average',
        summary: 'The plain mean the registry reports, mixing every kind of feedback row.',
        rule: 'Mean of non-revoked values, as `getSummary` returns it. Useful as a baseline; not a quality score.',
        where: 'Raw on-chain tile; waterfall “Every review” step.',
        caveat:
          'A single 0–5 star rating and an uptime of 99 pull the same average in different directions.',
      },
      {
        id: '8004scan',
        name: '8004scan score',
        summary: 'A second opinion read live from 8004scan’s public API.',
        rule: 'The overall score and its feedback average, side by side with this explorer’s numbers.',
        where: '8004scan tile; “vs 8004scan” tab.',
        caveat:
          '8004scan is a comparison, not a dependency. If its API is unreachable the tile empties and nothing else changes.',
      },
    ],
  },
  {
    id: 'network',
    title: 'Network health',
    intro:
      'The network page works on one window of a chain’s feedback feed. It finds the habits that are invisible on a single agent’s page.',
    metrics: [
      {
        id: 'network-average',
        name: 'Network average',
        summary: 'The mean of normalised rating rows only, 0–100, with no weighting.',
        where: 'Network health header.',
        caveat:
          'It is a description of the feed, not a ranking. One agent with many reviews moves it more than many small agents.',
      },
      {
        id: 'perfect-share',
        name: 'Perfect share',
        summary: 'The share of rating rows at 99 or above after normalisation.',
        where: 'Network health header.',
        caveat:
          'A high perfect share can be genuine enthusiasm or a sign of coordinated reviews; the suspect list is the follow-up.',
      },
      {
        id: 'suspects',
        name: 'Suspect reviewers',
        summary:
          'Reviewers carrying at least one reviewer label, ranked by how many warnings they collect.',
        rule: 'Suspicion score: warning labels count 2, informational labels count 1. Only labelled reviewers appear.',
        where: 'Network health suspect table.',
      },
      {
        id: 'lookalikes',
        name: 'Lookalike agents',
        summary: 'Groups of agents whose reviewer sets nearly coincide.',
        rule: 'Two agents are linked when their reviewer sets have a Jaccard similarity of 0.8 or more and share at least two reviewers; groups are the connected components.',
        where: 'Network health lookalikes panel.',
        caveat:
          'A shared reviewer is not proof of collusion. Popular agents can legitimately share reviewers.',
      },
    ],
  },
];
