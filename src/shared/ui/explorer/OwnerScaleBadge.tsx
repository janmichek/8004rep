import { Boxes, Layers, UserRound, Users, type LucideIcon } from 'lucide-react';
import type { OwnerScale, OwnerScaleBracket } from '../../lib/explorer/data/ownerScale';

const ICONS: Record<OwnerScaleBracket, LucideIcon> = {
  single: UserRound,
  small: Users,
  portfolio: Layers,
  mass: Boxes,
};

type Props = {
  scale: OwnerScale;
  /** Prefix the bracket with the owner's agent count. */
  count?: boolean | undefined;
};

/** One owner-scale bracket, drawn with the same icon-chip language as flags and reviewers. */
export function OwnerScaleBadge({ scale, count }: Props) {
  const Icon = ICONS[scale.bracket];
  const agents = `${scale.agents} ${scale.agents === 1 ? 'agent' : 'agents'}`;
  const text = count ? `${agents} · ${scale.label}` : scale.label;

  return (
    <span className={`chip owner-chip owner-${scale.bracket}`}>
      <Icon size={12} strokeWidth={2} aria-hidden="true" />
      {text}
    </span>
  );
}
