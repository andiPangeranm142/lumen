import './index.css';

import { useEffect, useState } from 'react';
import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import type { SplashResponse } from '../shared/api';
import { MAX_DAILY_SCORE } from '../shared/game';
import { fetchSplash } from './lib/api';
import { difficultyLabel, formatDate } from './lib/format';

/**
 * Inline feed view — kept deliberately light: one small fetch, no game
 * logic. The play button always works, even if the fetch fails.
 */
export const Splash = () => {
  const [data, setData] = useState<SplashResponse | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void fetchSplash()
      .then((response) => {
        if (!cancelled) {
          setData(response);
        }
      })
      .catch(() => {
        // The play button still works without splash data.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const played = data?.played ?? false;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-4 overflow-hidden bg-glass-deep px-6 py-8 text-center">
      <div className="relative flex flex-col items-center gap-4">
        <p className="font-display text-sm tracking-[0.3em] text-beam-cyan" aria-hidden="true">
          ✦ ✦ ✦
        </p>
        <div>
          <h1 className="font-display text-4xl font-bold tracking-[0.18em] text-ink">
            LUMEN
          </h1>
          <p className="mt-1 font-body text-xl text-ink-soft">
            The Daily Lightworks
          </p>
        </div>
        <p className="font-display text-base font-bold tracking-wide text-gold">
          Bend the light. Light the crystals.
        </p>

        {data !== undefined ? (
          <p className="inline-flex items-center gap-1.5 rounded-full border border-glass-edge bg-glass px-4 py-1.5 font-display text-xs font-bold tracking-widest text-ink">
            DAY #{data.gameNumber} · {formatDate(data.date)} ·{' '}
            {difficultyLabel(data.difficulty).toUpperCase()}
          </p>
        ) : undefined}

        {data !== undefined && data.streak > 0 ? (
          <p className="inline-flex items-center gap-1.5 rounded-full border border-gold bg-glass px-4 py-1.5 font-display text-xs font-bold tracking-widest text-gold">
            ✦ {data.streak}-DAY STREAK
          </p>
        ) : undefined}

        {data !== undefined ? (
          <p className="font-body text-base text-ink-soft">
            Board mood: {data.moodLabel}
            {data.totalPlayers > 0
              ? ` · ${data.totalPlayers} ${data.totalPlayers === 1 ? 'solver' : 'solvers'} today`
              : ''}
          </p>
        ) : undefined}

        {played ? (
          <div className="flex animate-fade-in flex-col items-center gap-1">
            <p className="font-display text-lg font-bold text-ink">
              {data?.score !== undefined
                ? `You scored ${data.score}/${MAX_DAILY_SCORE} today`
                : "Today's board is lit."}
            </p>
            <p className="font-body text-lg text-ink-soft">
              Return at midnight UTC for a new board.
            </p>
          </div>
        ) : (
          <p className="max-w-xs font-body text-lg leading-relaxed text-ink">
            One board. One beam. Three crystals. How few mirrors can you do
            it with?
          </p>
        )}

        <button
          type="button"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
          className="cursor-pointer rounded-full bg-gold px-8 py-3.5 font-display text-base font-bold tracking-wide text-glass-deep shadow-lg transition hover:brightness-110 active:scale-95"
        >
          {played ? "See today's results" : 'Bend the light'}
        </button>

        {data !== undefined && data.topScore !== undefined ? (
          <p className="font-body text-base text-ink-soft">
            Top score today: {data.topScore}
          </p>
        ) : undefined}
      </div>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
