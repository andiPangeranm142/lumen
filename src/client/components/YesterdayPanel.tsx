/**
 * Yesterday's panel: yesterday's board as a static mini-board, your
 * mirrors vs par, and THE OPTIMAL SOLUTION layout rendered as a second
 * mini-board — the daily lesson. On day 1 there is no yesterday yet.
 */
import { useEffect, useState } from 'react';
import type { YesterdayResponse } from '../../shared/api';
import type { Board, Mirror } from '../../shared/game';
import { BOARD_SIZE, cellKey } from '../../shared/game';
import { fetchYesterday, toErrorMessage } from '../lib/api';
import { difficultyLabel, formatDate } from '../lib/format';
import { EmptyState } from './States';

const BEAM_HEX: Record<string, string> = {
  cyan: '#22d3ee',
  magenta: '#f472b6',
  amber: '#fbbf24',
};

const CRYSTAL_LETTER: Record<string, string> = {
  cyan: 'C',
  magenta: 'M',
  amber: 'A',
};

/** A small static board: sources, crystals, blockers, splitter, filters,
 * and (optionally) a mirror layout — no beam, no interaction. */
export const MiniBoard = ({
  board,
  mirrors,
  label,
}: {
  board: Board;
  mirrors: Mirror[];
  label: string;
}) => {
  const mirrorMap = new Map(
    mirrors.map((mirror) => [cellKey(mirror.x, mirror.y), mirror.orientation])
  );
  const crystalMap = new Map(
    board.crystals.map((crystal) => [
      cellKey(crystal.x, crystal.y),
      crystal.color,
    ])
  );
  const sourceMap = new Map(
    board.sources.map((source) => [
      cellKey(source.x, source.y),
      { color: source.color, dir: source.dir },
    ])
  );
  const blockerSet = new Set(
    board.blockers.map((blocker) => cellKey(blocker.x, blocker.y))
  );
  const splitterKey =
    board.splitter === undefined
      ? undefined
      : cellKey(board.splitter.x, board.splitter.y);
  const filterMap = new Map(
    board.filters.map((filter) => [
      cellKey(filter.x, filter.y),
      filter.color,
    ])
  );
  const cells = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      const key = cellKey(x, y);
      const mirror = mirrorMap.get(key);
      const crystalColor = crystalMap.get(key);
      const source = sourceMap.get(key);
      const filterColor = filterMap.get(key);
      const isBlocker = blockerSet.has(key);
      const isSplitter = splitterKey !== undefined && key === splitterKey;
      const pct = 100 / BOARD_SIZE;
      cells.push(
        <div
          key={key}
          className="absolute flex items-center justify-center border border-glass-edge bg-glass"
          style={{
            left: `${x * pct}%`,
            top: `${y * pct}%`,
            width: `${pct}%`,
            height: `${pct}%`,
          }}
        >
          {source !== undefined ? (
            <span
              className="block h-3 w-3 rounded-full"
              style={{ backgroundColor: BEAM_HEX[source.color] }}
              aria-hidden="true"
            />
          ) : crystalColor !== undefined ? (
            <span
              className="flex h-4 w-4 rotate-45 items-center justify-center border-2"
              style={{ borderColor: BEAM_HEX[crystalColor] }}
              aria-hidden="true"
            >
              <span className="-rotate-45 text-[8px] font-bold" style={{ color: BEAM_HEX[crystalColor] }}>
                {CRYSTAL_LETTER[crystalColor]}
              </span>
            </span>
          ) : isBlocker ? (
            <span className="block h-3 w-3 rounded-[2px] bg-glass-raised" aria-hidden="true" />
          ) : isSplitter ? (
            <span className="block h-3 w-3 rounded-full border-2 border-ink" aria-hidden="true" />
          ) : filterColor !== undefined ? (
            <span
              className="block h-3 w-3 rounded-full border-2"
              style={{ borderColor: BEAM_HEX[filterColor] }}
              aria-hidden="true"
            />
          ) : mirror !== undefined ? (
            <span
              className="block h-4 w-0.5 bg-ink"
              style={{
                transform: mirror === '/' ? 'rotate(45deg)' : 'rotate(-45deg)',
              }}
              aria-hidden="true"
            />
          ) : null}
        </div>
      );
    }
  }
  return (
    <div>
      <p className="mb-1 font-display text-xs font-bold tracking-widest text-ink-soft">
        {label}
      </p>
      <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-glass-edge bg-glass-deep">
        {cells}
      </div>
    </div>
  );
};

export const YesterdayPanel = () => {
  const [data, setData] = useState<YesterdayResponse | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void fetchYesterday()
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
  }, []);

  if (error !== undefined) {
    return <EmptyState message={`Could not load yesterday: ${error}`} />;
  }
  if (data === undefined) {
    return <div className="h-40 animate-pulse rounded-xl bg-glass" />;
  }
  if (data.board === undefined) {
    return (
      <EmptyState message="No yesterday yet — today is the first board. Come back tomorrow to see the optimal solution." />
    );
  }
  const board = data.board;
  const par = board.par ?? 0;
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="font-display text-base font-bold text-ink">
          Lumen #{data.gameNumber} · {formatDate(data.date)} ·{' '}
          {difficultyLabel(data.difficulty)}
        </p>
        {data.played ? (
          <p className="mt-1 font-body text-base text-ink-soft">
            You used {data.myMirrorsUsed} mirrors · par {par} · score{' '}
            {data.myScore}
            {data.myMirrorsUsed !== undefined && data.myMirrorsUsed <= par
              ? ' — perfect.'
              : ' — the optimal route is below.'}
          </p>
        ) : (
          <p className="mt-1 font-body text-base text-ink-soft">
            You did not play yesterday. Par was {par} — here is how the
            board is best bent.
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <MiniBoard board={board} mirrors={[]} label="YESTERDAY'S BOARD" />
        <MiniBoard
          board={board}
          mirrors={board.optimal ?? []}
          label={`OPTIMAL — ${par} MIRRORS`}
        />
      </div>
      <p className="font-body text-sm text-ink-soft">
        The optimal solution is published every day, so every board teaches
        you something for tomorrow.
      </p>
    </div>
  );
};
