/**
 * Leaderboards: today's top 10 by score (fewest mirrors wins ties by
 * finish time) and the all-time streaks top 10. Each panel fetches its
 * own data and shows its own empty state.
 */
import { useEffect, useState } from 'react';
import type { LeaderboardResponse, StreakLeaderboardResponse } from '../../shared/api';
import { fetchLeaderboard, fetchStreakLeaderboard, toErrorMessage } from '../lib/api';
import { rankLabel } from '../lib/format';
import { EmptyState } from './States';

export const LeaderboardPanel = ({
  refreshKey = 0,
}: {
  refreshKey?: number;
}) => {
  const [data, setData] = useState<LeaderboardResponse | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void fetchLeaderboard()
      .then((response) => {
        if (!cancelled) {
          setData(response);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(toErrorMessage(err));
        }
      });
    return () => {
      cancelled = true;
    };
    // Re-fetch when the parent signals a new solve (refreshKey bumps).
  }, [refreshKey]);

  if (error !== undefined) {
    return <EmptyState message={`Could not load the leaderboard: ${error}`} />;
  }
  if (data === undefined) {
    return (
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-10 animate-pulse rounded-lg bg-glass" />
        ))}
      </div>
    );
  }
  if (data.entries.length === 0) {
    return (
      <EmptyState message="No solvers yet today — light it up and be the first." />
    );
  }
  return (
    <div className="flex flex-col gap-1">
      {data.entries.map((entry) => (
        <div
          key={entry.username}
          className="flex items-center gap-3 rounded-lg border border-glass-edge bg-glass px-3 py-2"
        >
          {entry.snoovatar !== undefined ? (
            <img src={entry.snoovatar} alt="" className="h-7 w-7 rounded-full" />
          ) : null}
          <span className="w-8 font-display text-sm font-bold text-ink-soft">
            {rankLabel(entry.rank)}
          </span>
          <span className="flex-1 truncate font-body text-base font-semibold text-ink">
            {entry.username}
            {entry.perfect ? (
              <span className="ml-2 font-display text-xs font-bold text-gold">✦ PERFECT</span>
            ) : null}
          </span>
          <span className="font-body text-sm text-ink-soft">
            {entry.mirrorsUsed} mirrors
          </span>
          <span className="font-display text-base font-bold tabular-nums text-ink">
            {entry.score}
          </span>
        </div>
      ))}
      {data.me !== undefined ? (
        <div className="mt-1 flex items-center gap-3 rounded-lg border border-beam-cyan/50 bg-glass-raised px-3 py-2">
          <span className="w-8 font-display text-sm font-bold text-beam-cyan">
            {rankLabel(data.me.rank)}
          </span>
          <span className="flex-1 truncate font-body text-base font-semibold text-ink">
            You
          </span>
          <span className="font-body text-sm text-ink-soft">
            {data.me.mirrorsUsed} mirrors
          </span>
          <span className="font-display text-base font-bold tabular-nums text-ink">
            {data.me.score}
          </span>
        </div>
      ) : null}
      <p className="mt-1 text-center font-body text-sm text-ink-soft">
        {data.totalPlayers} {data.totalPlayers === 1 ? 'solver' : 'solvers'} today
      </p>
    </div>
  );
};

export const StreakLeaderboardPanel = ({
  refreshKey = 0,
}: {
  refreshKey?: number;
}) => {
  const [data, setData] = useState<StreakLeaderboardResponse | undefined>(
    undefined
  );
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void fetchStreakLeaderboard()
      .then((response) => {
        if (!cancelled) {
          setData(response);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(toErrorMessage(err));
        }
      });
    return () => {
      cancelled = true;
    };
    // Re-fetch when the parent signals a new solve (refreshKey bumps).
  }, [refreshKey]);

  if (error !== undefined) {
    return <EmptyState message={`Could not load the streaks: ${error}`} />;
  }
  if (data === undefined) {
    return (
      <div className="flex flex-col gap-2">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-10 animate-pulse rounded-lg bg-glass" />
        ))}
      </div>
    );
  }
  if (data.entries.length === 0) {
    return (
      <EmptyState message="No streaks yet — finish today and start yours." />
    );
  }
  return (
    <div className="flex flex-col gap-1">
      {data.entries.map((entry) => (
        <div
          key={entry.username}
          className="flex items-center gap-3 rounded-lg border border-glass-edge bg-glass px-3 py-2"
        >
          {entry.snoovatar !== undefined ? (
            <img src={entry.snoovatar} alt="" className="h-7 w-7 rounded-full" />
          ) : null}
          <span className="w-8 font-display text-sm font-bold text-ink-soft">
            {rankLabel(entry.rank)}
          </span>
          <span className="flex-1 truncate font-body text-base font-semibold text-ink">
            {entry.username}
          </span>
          <span className="font-display text-base font-bold tabular-nums text-gold">
            {entry.bestStreak} {entry.bestStreak === 1 ? 'day' : 'days'}
          </span>
        </div>
      ))}
    </div>
  );
};
