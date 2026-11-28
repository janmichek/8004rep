import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, test } from 'vitest';
import { useDismiss } from './useDismiss';

afterEach(cleanup);

function Harness({ initial }: { initial: boolean }) {
  const [open, setOpen] = useState(initial);
  const root = useRef<HTMLDivElement>(null);

  useDismiss(root, open, () => setOpen(false));

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <div ref={root}>
        <span>Inside</span>
      </div>
      {open ? <span>Panel</span> : null}
    </div>
  );
}

describe('useDismiss', () => {
  test('keeps a closed popover quiet', () => {
    render(<Harness initial={false} />);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Panel')).toBeNull();
  });

  test('ignores pointer-down inside and closes outside', () => {
    render(<Harness initial />);

    fireEvent.mouseDown(screen.getByText('Inside'));
    expect(screen.getByText('Panel')).toBeTruthy();

    fireEvent.mouseDown(document.body);
    expect(screen.queryByText('Panel')).toBeNull();
  });

  test('ignores other keys and closes on Escape', () => {
    render(<Harness initial />);

    fireEvent.keyDown(document, { key: 'Enter' });
    expect(screen.getByText('Panel')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Panel')).toBeNull();
  });

  test('closes on Escape and can reopen', () => {
    render(<Harness initial />);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Panel')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('Panel')).toBeTruthy();
  });
});
