import { useId } from 'react';

type Props = {
  size?: number | undefined;
  /** Set when the mark sits next to the wordmark and the link already names it. */
  decorative?: boolean | undefined;
};

/**
 * The repuscan seal: a lowercase r drawn as a reputation signal inside a dark
 * tile, with a cyan-to-blue ring. One mark reused in the header and the hero.
 */
export function BrandMark({ size = 28, decorative }: Props) {
  const id = useId().replace(/:/g, '');
  const ring = `ring-${id}`;
  const stroke = `stroke-${id}`;

  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : 'repuscan'}
      aria-hidden={decorative ? true : undefined}
    >
      <defs>
        <linearGradient id={ring} x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
          <stop stopColor="#67e8f9" />
          <stop offset="0.55" stopColor="#22d3ee" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id={stroke} x1="10" y1="9" x2="21" y2="22" gradientUnits="userSpaceOnUse">
          <stop stopColor="#a5f3fc" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="29" height="29" rx="9" fill={`url(#${ring})`} />
      <rect x="4" y="4" width="24" height="24" rx="6.5" fill="#061522" />
      <path
        d="M10 21.5V12.4c0-1.9 1.55-3.4 3.4-3.4h4.2c1.85 0 3.4 1.55 3.4 3.4 0 1.6-1.15 2.95-2.7 3.3l3.3 5.8"
        fill="none"
        stroke={`url(#${stroke})`}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2.4"
      />
      <circle cx="22.1" cy="21.5" r="1.8" fill="#22d3ee" />
    </svg>
  );
}
