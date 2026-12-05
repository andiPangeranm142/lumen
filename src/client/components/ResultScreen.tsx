/**
 * The result card: one end screen only. Crystals, mirrors used vs par,
 * speed, score, rank, streak, flair — then Share to the pinned thread
 * and the countdown to the next board. The par is revealed here for the
 * first time (never before finishing, or the puzzle is spoiled).
 */
import type { GameResult } from '../../shared/api';
import { MAX_DAILY_SCORE } from '../../shared/game';
import { formatDuration } from '../lib/format';
import { Countdown } from './Countdown';

type ResultScreenProps = {
  result: GameResult;
  shareState: 'idle' | 'sharing' | 'shared' | 'copied' | 'failed';
  onShare: () => void;
  onPractice: () => void;
};

export const ResultScreen = ({
  result,
  shareState,
  onShare,
  onPractice,
}: ResultScreenProps) => {
  const speedBonus = Math.max(
    0,
    result.score - 300 - (result.perfect ? 100 : 0)
  );
  return (
    <div className="animate-stamp-in flex flex-col gap-4 rounded-xl border border-gold/40 bg-glass p-5 shadow-lg">
      <div className="text-center">
        <p className="font-display text-sm font-bold tracking-[0.25em] text-gold">
          {result.perfect ? '✦ PERFECT — AT PAR OR BETTER' : 'ALL 3 CRYSTALS LIT'}
        </p>
        <p className="mt-1 font-display text-5xl font-bold text-ink">
          {result.score}
          <span className="text-xl text-ink-soft"> / {MAX_DAILY_SCORE}</span>
        </p>
      </div>
      <div className="flex flex-col gap-1.5 border-t border-glass-edge pt-3 font-body text-base">
        <div className="flex justify-between">
          <span className="text-ink-soft">Crystals</span>
          <span className="font-semibold text-ink">3 / 3 · 300</span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-soft">Mirrors</span>
          <span className="font-semibold text-ink">
            {result.mirrorsUsed} mirrors · par {result.par}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-soft">Moves</span>
          <span className="font-semibold text-ink">
            {result.moves} {result.moves === 1 ? 'move' : 'moves'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-soft">Speed</span>
          <span className="font-semibold text-ink">
            {formatDuration(result.timeMs)} · +{speedBonus}
          </span>
        </div>
        {result.perfect ? (
          <div className="flex justify-between">
            <span className="text-ink-soft">Perfect bonus</span>
            <span className="font-semibold text-gold">+100</span>
          </div>
        ) : null}
        <div className="flex justify-between">
          <span className="text-ink-soft">Rank today</span>
          <span className="font-semibold text-ink">
            {result.rank !== undefined
              ? `#${result.rank} of ${result.totalPlayers}`
              : `${result.totalPlayers} ${result.totalPlayers === 1 ? 'solver' : 'solvers'} today`}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-soft">Streak</span>
          <span className="font-semibold text-ink">
            {result.streak} {result.streak === 1 ? 'day' : 'days'}
            {result.bestStreak > result.streak
              ? ` · best ${result.bestStreak}`
              : ''}
          </span>
        </div>
      </div>
      {result.flairEarned !== undefined ? (
        <p className="rounded-full border border-gold bg-gold/10 px-4 py-2 text-center font-display text-sm font-bold text-gold">
          {result.flairEarned}
          {result.flairAwarded ? '' : ' (flair could not be set — try again tomorrow)'}
        </p>
      ) : null}
      <button
        type="button"
        onClick={onShare}
        disabled={shareState === 'sharing'}
        className="cursor-pointer rounded-full bg-beam-cyan px-4 py-3 font-display text-base font-bold text-glass-deep transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {shareState === 'sharing'
          ? 'Sharing…'
          : shareState === 'shared'
            ? 'Shared to the discussion'
            : shareState === 'copied'
              ? 'Copied — paste it in the comments'
              : 'Share your result'}
      </button>
      {shareState === 'failed' ? (
        <p className="text-center font-body text-sm text-danger">
          Sharing failed — your result was copied to the clipboard instead.
        </p>
      ) : null}
      <div className="flex items-center justify-between border-t border-glass-edge pt-3">
        <span className="font-body text-sm text-ink-soft">Next board in</span>
        <Countdown />
        <button
          type="button"
          onClick={onPractice}
          className="cursor-pointer font-display text-sm font-bold text-beam-cyan underline-offset-2 hover:underline"
        >
          Practice board
        </button>
      </div>
    </div>
  );
};
