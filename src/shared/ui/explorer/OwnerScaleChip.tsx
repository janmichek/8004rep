import type { OwnerScale } from '../../lib/explorer/data/ownerScale';
import { Hint } from './Hint';
import { OwnerScaleBadge } from './OwnerScaleBadge';

type Props = {
  scale: OwnerScale;
  count?: boolean | undefined;
};

/** The explainable chip used wherever an owner count is shown. */
export function OwnerScaleChip({ scale, count }: Props) {
  return (
    <Hint text={scale.rule} docs="owner-scale">
      <span className="hint-anchor">
        <OwnerScaleBadge scale={scale} count={count} />
      </span>
    </Hint>
  );
}
