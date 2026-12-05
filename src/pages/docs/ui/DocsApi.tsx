import { DocsSectionHead } from './DocsSectionHead';

export function DocsApi() {
  return (
    <section id="api" className="docs-section">
      <DocsSectionHead
        id="api"
        title="API and published formula"
        intro="The score is not a private ranking. The formula, parameters and every input are published, and the same report the page renders is available as JSON."
      />
      <pre>
        <code>{`curl https://repuscan.example/api/reputation/spec
curl https://repuscan.example/api/agents/8453/1
curl https://repuscan.example/api/agents/8453/1/reputation
curl 'https://repuscan.example/api/feedbacks?env=mainnet&pageSize=100'
curl 'https://repuscan.example/api/owners?chain=8453&window=300'
curl 'https://repuscan.example/api/owners/directory?chain=8453&page=1&pageSize=50'`}</code>
      </pre>
      <p>
        <code>GET /api/agents</code>, <code>GET /api/feedbacks</code>, <code>GET /api/owners</code>{' '}
        and <code>GET /api/owners/directory</code> back the list pages from the same index, so a
        list is one request instead of a scan of every network. Each accepts <code>env</code> and{' '}
        <code>chain</code>; feedback and full-directory pages add <code>page</code>/
        <code>pageSize</code>, while the owner window reads the newest <code>window</code> agents
        per chain.
      </p>
      <p>
        <code>GET /api/reputation/spec</code> returns the versioned formula: prior strength
        <code>alpha0: 3</code>, neutral mean <code>mu0: 0.5</code>, the 30-day unit window, the
        90-day half-life, the confidence thresholds, the tag taxonomy and the seven waterfall steps.
        It is cached as immutable per formula version.
      </p>
      <p>
        <code>GET /api/agents/&#123;chainId&#125;/&#123;tokenId&#125;/reputation</code> returns the
        filtered score, its 80% credible interval, confidence, cost to fake, funnel, concentration,
        contributions, waterfall, counts, telemetry, findings and responsiveness, plus the
        chain-wide tag scales and a SHA-256 <code>contentHash</code> over canonical inputs. Hash the
        same canonical JSON to verify a report.
      </p>
      <p>
        The full written contract is{' '}
        <a
          href="https://github.com/janmichek/repuscan/blob/main/docs/reputation-spec-v1.md"
          target="_blank"
          rel="noopener noreferrer"
        >
          docs/reputation-spec-v1
        </a>
        ; the implementation is <code>shared/reputation</code>, the same module the indexer and the
        browser run. The OpenAPI document is generated from <code>shared/schemas.ts</code>.
      </p>
      <p className="docs-note">
        8004scan still appears on the agent page, but only as a comparison tile and the “vs
        8004scan” tab. It does not feed the list, the network totals or the ranking.
      </p>
    </section>
  );
}
