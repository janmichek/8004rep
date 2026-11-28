import { Files, Stamp, ThumbsDown, UserRound, Users, type LucideIcon } from 'lucide-react';
import type { FocusEvent, MouseEvent } from 'react';
import { LABEL_INFO, type ReviewerLabel } from '../../lib/explorer/data/reviewerProfile';

const ICONS: Record<ReviewerLabel, LucideIcon> = {
  'rubber-stamp': Stamp,
  'single-agent': UserRound,
  bulk: Files,
  mass: Users,
  harsh: ThumbsDown,
};

type Props = {
  label: ReviewerLabel;
  onMouseEnter?: (event: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: () => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: () => void;
};

export function ReviewerChip({ label, ...events }: Props) {
  const Icon = ICONS[label];

  return (
    <span {...events} className={`chip reviewer-chip reviewer-${label}`}>
      <Icon size={12} strokeWidth={2} aria-hidden="true" />
      {LABEL_INFO[label].label}
    </span>
  );
}
