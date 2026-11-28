import { Fragment } from 'react';
import { ownerScale } from '../../../shared/lib/explorer';
import { OwnerScaleBadge } from '../../../shared/ui';

const SAMPLES = [1, 3, 20, 60].flatMap((count) => {
  const scale = ownerScale(count);

  return scale ? [scale] : [];
});

/**
 * The owner-count brackets, shown with the exact chips the tables use. The
 * rules come from ownerScale(), so docs and UI cannot drift apart.
 */
export function DocsOwnerScale() {
  return (
    <>
      <p>
        The chip next to an owner count translates the identity registry’s <code>balanceOf</code>{' '}
        into one bracket. It is context for the reader, not an input to the filtered score.
      </p>
      <dl className="metric-list">
        {SAMPLES.map((scale) => (
          <Fragment key={scale.bracket}>
            <dt>
              <OwnerScaleBadge scale={scale} />
            </dt>
            <dd>{scale.rule}</dd>
          </Fragment>
        ))}
      </dl>
      <p className="docs-note">
        Platforms and marketplaces can legitimately run many agents. The mass bracket asks for a
        second look at whether the registrations are distinct services; it does not prove spam.
      </p>
    </>
  );
}
