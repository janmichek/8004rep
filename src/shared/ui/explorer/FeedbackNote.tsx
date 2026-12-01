import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { resolveFeedbackText } from '../../lib/explorer/data/metadata';
import { Hint } from './Hint';

type Loaded = { uri: string; text?: string | undefined; settled: boolean };

/** Tables render hundreds of rows, so a comment is fetched only when it scrolls near view. */
const LAZY_MARGIN = '200px';

function useNearViewport(): [RefObject<HTMLSpanElement | null>, boolean] {
  const ref = useRef<HTMLSpanElement>(null);
  const [near, setNear] = useState(() => !('IntersectionObserver' in globalThis));

  useEffect(() => {
    if (near) return undefined;
    const node = ref.current;

    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: LAZY_MARGIN }
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, [near]);

  return [ref, near];
}

export function FeedbackNote({ uri }: { uri: string }) {
  const [holder, near] = useNearViewport();
  const [state, setState] = useState<Loaded>({ uri, settled: false });

  useEffect(() => {
    if (!near) return undefined;
    let live = true;
    void resolveFeedbackText(uri).then((text) => {
      if (live) setState({ uri, text, settled: true });
    });

    return () => {
      live = false;
    };
  }, [uri, near]);

  const current = state.uri === uri ? state : undefined;

  if (current?.text) {
    return (
      <Hint text={current.text} plain>
        <span ref={holder} className="ellipsis">
          “{current.text}”
        </span>
      </Hint>
    );
  }

  if (current?.settled)
    return (
      <span ref={holder} className="muted">
        —
      </span>
    );

  return <span ref={holder} />;
}
