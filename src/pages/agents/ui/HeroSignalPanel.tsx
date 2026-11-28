import { Link } from '@tanstack/react-router';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';

const FORMULA = '(α₀μ₀ + Σ Wc·r̄c) / (α₀ + Σ Wc)';

export function HeroSignalPanel() {
  return (
    <aside className="hero-signal" aria-label="How rep-1.0 is computed">
      <div className="signal-head">
        <span className="signal-live">
          <span className="signal-live-dot" /> deterministic
        </span>
        <code>rep-1.0</code>
      </div>
      <div className="signal-body">
        <p className="signal-eyebrow">Filtered score</p>
        <p className="signal-formula">{FORMULA}</p>
        <div className="signal-bars" aria-hidden="true">
          <span style={{ width: '82%' }} />
          <span style={{ width: '64%' }} />
          <span style={{ width: '41%' }} />
          <span style={{ width: '23%' }} />
        </div>
        <p className="signal-caption">
          Ratings only. Self-reviews excluded. One vote per wallet, tag and 30-day window.
        </p>
      </div>
      <ul className="signal-steps">
        <li>
          <span>01</span>
          <b>Collect</b>
          <small>identity + feedback events</small>
        </li>
        <li>
          <span>02</span>
          <b>Filter</b>
          <small>self, repeats, bursts</small>
        </li>
        <li>
          <span>03</span>
          <b>Weight</b>
          <small>90-day half-life</small>
        </li>
        <li>
          <span>04</span>
          <b>Interval</b>
          <small>80% credible band</small>
        </li>
      </ul>
      <Link className="signal-link" to="/docs">
        <ShieldCheck size={15} aria-hidden="true" />
        Read the method
        <ArrowUpRight size={14} aria-hidden="true" />
      </Link>
    </aside>
  );
}
