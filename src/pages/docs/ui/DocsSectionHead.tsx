import type { ReactNode } from 'react';
import { docsNumber } from './docsSections';

type Props = {
  id: string;
  title: string;
  intro?: ReactNode;
};

/** Numbered section opener, mirroring the reference-style methodology docs. */
export function DocsSectionHead({ id, title, intro }: Props) {
  return (
    <>
      <p className="docs-section-index">
        <span>{docsNumber(id)}</span>
        Section
      </p>
      <h2>{title}</h2>
      {intro ? <p className="docs-section-intro">{intro}</p> : null}
    </>
  );
}
