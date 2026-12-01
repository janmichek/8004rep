import {
  cloneElement,
  useEffect,
  useState,
  type FocusEvent,
  type MouseEvent,
  type ReactElement,
} from 'react';
import { createPortal } from 'react-dom';
import { Link } from '@tanstack/react-router';

type HintChild = ReactElement<{
  onMouseEnter?: (event: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: () => void;
  onFocus?: (event: FocusEvent<HTMLElement>) => void;
  onBlur?: () => void;
}>;

type Props = {
  text?: string | undefined;
  /** Docs page section id to land on. Without it the link opens the Docs page top. */
  docs?: string | undefined;
  /** Truncated values / labels: app popup only, no Docs “More” link. */
  plain?: boolean | undefined;
  children: HintChild;
};

type Spot = { x: number; y: number; below: boolean };

const SHOW_DELAY_MS = 220;
const HIDE_DELAY_MS = 300;
const HINT_MAX_WIDTH = 280;
const HINT_EDGE = 12;
const HINT_GAP = 8;

type TimerIds = { show: number | undefined; hide: number | undefined };

/** One visible tooltip at a time, so the timer can be module-level and synchronous. */
const timers: TimerIds = { show: undefined, hide: undefined };

function cancelHide() {
  window.clearTimeout(timers.hide);
  timers.hide = undefined;
}

/**
 * Reka-style tooltip on an arbitrary child. The child keeps its own box, so a
 * tile stays a tile and a table button stays a button; the bubble is portalled
 * and placed from the child's rect.
 *
 * Timer ids live in a stable state object rather than refs: the pointer can
 * leave the trigger and enter the bubble before React re-renders, and cancelling
 * the actual timer synchronously is what keeps the hint open on that crossing.
 */
export function Hint({ text, docs, plain, children }: Props) {
  const [spot, setSpot] = useState<Spot | null>(null);

  useEffect(
    () => () => {
      window.clearTimeout(timers.show);
      window.clearTimeout(timers.hide);
    },
    []
  );

  function show(node: HTMLElement) {
    window.clearTimeout(timers.show);
    cancelHide();
    timers.show = window.setTimeout(() => {
      const rect = node.getBoundingClientRect();
      const half = HINT_MAX_WIDTH / 2;
      const min = half + HINT_EDGE;
      const max = window.innerWidth - half - HINT_EDGE;
      const x = Math.min(Math.max(rect.left + rect.width / 2, min), max);
      const below = rect.top < 120;
      const y = below ? rect.bottom + HINT_GAP : rect.top - HINT_GAP;

      setSpot({ x, y, below });
    }, SHOW_DELAY_MS);
  }

  function scheduleHide() {
    window.clearTimeout(timers.show);
    cancelHide();
    timers.hide = window.setTimeout(() => setSpot(null), HIDE_DELAY_MS);
  }

  if (!text) return children;

  const child = cloneElement(children, {
    onMouseEnter: (event) => show(event.currentTarget),
    onMouseLeave: scheduleHide,
    onFocus: (event) => show(event.currentTarget),
    onBlur: scheduleHide,
  });

  return (
    <>
      {child}
      {spot
        ? createPortal(
            <span
              className={`hint${spot.below ? ' hint-below' : ''}`}
              role="tooltip"
              style={{
                position: 'fixed',
                left: spot.x,
                top: spot.y,
                zIndex: 60,
                transform: spot.below ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
              }}
              onMouseEnter={cancelHide}
              onMouseLeave={scheduleHide}
            >
              <span className="hint-text">{text}</span>
              {plain ? null : (
                <Link className="hint-more" to="/docs" hash={docs ?? ''}>
                  More
                </Link>
              )}
            </span>,
            document.body
          )
        : null}
    </>
  );
}
