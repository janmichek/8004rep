import { Hint } from '../../../shared/ui';
import type { GuideMetric } from './docsTypes';

export function DocsMetricCard({ metric }: { metric: GuideMetric }) {
  return (
    <article id={metric.id} className="docs-metric">
      <h3>
        <Hint text={`Link to ${metric.name}`} plain>
          <a href={`#${metric.id}`}>{metric.name}</a>
        </Hint>
      </h3>
      <p>{metric.summary}</p>
      {metric.rule ? <p className="docs-rule">{metric.rule}</p> : null}
      {metric.where ? (
        <p className="docs-where">
          <span>Seen in</span> {metric.where}
        </p>
      ) : null}
      {metric.caveat ? (
        <p className="docs-caveat">
          <span>Worth knowing</span> {metric.caveat}
        </p>
      ) : null}
    </article>
  );
}
