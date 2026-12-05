/**
 * Board mood: one row from real solve data — the share of today's
 * solvers at par, the average mirrors used, and the solve count.
 */
import type { BoardMood } from '../../shared/api';

export const MoodMeter = ({ mood }: { mood: BoardMood }) => {
  const percent = Math.round(mood.atParShare * 100);
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-glass-edge bg-glass px-4 py-3 font-body text-base">
      <span className="font-display text-sm font-bold tracking-widest text-beam-cyan">
        BOARD MOOD: {mood.label.toUpperCase()}
      </span>
      {mood.solves === 0 ? (
        <span className="text-ink-soft">No solves yet today.</span>
      ) : (
        <span className="text-ink-soft">
          {percent}% solved at par · avg {mood.avgMirrors} mirrors ·{' '}
          {mood.solves} {mood.solves === 1 ? 'solve' : 'solves'}
        </span>
      )}
    </div>
  );
};
