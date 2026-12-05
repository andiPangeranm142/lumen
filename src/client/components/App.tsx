/**
 * Lumen — the daily game view.
 *
 * Play flow: tap an empty cell to place a mirror (default `/`), tap a
 * placed mirror to rotate it (`/` <-> `\`), use the Remove toggle to
 * take one back. The beam draws live on every move. When all 3 crystals
 * light, "Light it up" finishes the day — the server re-runs the same
 * tracer on the submitted layout before any score is recorded.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameResult, TodayResponse } from '../../shared/api';
import type { Board, Mirror } from '../../shared/game';
import {
  isLegalMirrorCell,
  traceBoard,
} from '../../shared/game';
import type { PublicBoard } from '../../shared/game';
import {
  fetchPractice,
  fetchStats,
  fetchToday,
  getAnonId,
  postShareComment,
  submitFinish,
  toErrorMessage,
} from '../lib/api';
import { copyText } from '../lib/clipboard';
import { difficultyLabel, formatDate, formatDuration } from '../lib/format';
import { notify } from '../lib/notify';
import { playChime, playSolve } from '../lib/sound';
import {
  reportAppReady,
  reportGameEnd,
  reportGameStart,
  reportInteraction,
  reportProgress,
} from '../lib/telemetry';
import { BoardView } from './Board';
import { Countdown } from './Countdown';
import { LightLogPanel } from './LightLogPanel';
import { LeaderboardPanel, StreakLeaderboardPanel } from './LeaderboardPanel';
import { MirrorTray } from './MirrorTray';
import { MoodMeter } from './MoodMeter';
import { ResultScreen } from './ResultScreen';
import { ErrorState, LoadingState } from './States';
import { YesterdayPanel } from './YesterdayPanel';

type Tab = 'leaderboard' | 'streaks' | 'yesterday' | 'stats';

const HOWTO_KEY = 'lumen:howto-seen';

const Flame = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
    <path
      d="M12 2 C12 2 5 8 5 14 a7 7 0 0 0 14 0 C19 8 12 2 12 2 Z"
      fill="#f2d57e"
    />
    <path
      d="M12 10 C12 10 8.5 13 8.5 16 a3.5 3.5 0 0 0 7 0 C15.5 13 12 10 12 10 Z"
      fill="#fbbf24"
    />
  </svg>
);

const HowToOverlay = ({ onClose }: { onClose: () => void }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-glass-deep/90 p-6"
    role="dialog"
    aria-label="How to play"
  >
    <div className="animate-slide-up flex w-full max-w-sm flex-col gap-4 rounded-xl border border-glass-edge bg-glass p-6">
      <h2 className="font-display text-2xl font-bold text-ink">How to play</h2>
      <ol className="flex list-decimal flex-col gap-2 pl-5 font-body text-base leading-relaxed text-ink">
        <li>Tap an empty cell to place a mirror. The beam bends live.</li>
        <li>Tap a placed mirror to rotate it. Remove takes one back.</li>
        <li>
          Light all 3 crystals, then tap “Light it up”. Fewest mirrors
          wins — par is the chase.
        </li>
      </ol>
      <div className="rounded-lg border border-glass-edge bg-glass-deep p-3 font-body text-sm text-ink-soft">
        Source → mirror → crystal. A splitter also sends a second beam
        clockwise; a filter changes the beam’s color. On Brisk and Wild
        days each crystal needs its own color.
      </div>
      <button
        type="button"
        onClick={onClose}
        className="cursor-pointer rounded-full bg-beam-cyan px-4 py-3 font-display text-base font-bold text-glass-deep transition hover:brightness-110 active:scale-95"
      >
        Start bending
      </button>
    </div>
  </div>
);

const StatsTab = ({ stats }: { stats: TodayResponse['stats'] }) => (
  <div className="flex flex-col gap-1.5 font-body text-base">
    <div className="flex justify-between rounded-lg border border-glass-edge bg-glass px-3 py-2">
      <span className="text-ink-soft">Games played</span>
      <span className="font-semibold text-ink">{stats.gamesPlayed}</span>
    </div>
    <div className="flex justify-between rounded-lg border border-glass-edge bg-glass px-3 py-2">
      <span className="text-ink-soft">Average score</span>
      <span className="font-semibold text-ink">{stats.avgScore}</span>
    </div>
    <div className="flex justify-between rounded-lg border border-glass-edge bg-glass px-3 py-2">
      <span className="text-ink-soft">Average mirrors</span>
      <span className="font-semibold text-ink">{stats.avgMirrors}</span>
    </div>
    <div className="flex justify-between rounded-lg border border-glass-edge bg-glass px-3 py-2">
      <span className="text-ink-soft">Current streak</span>
      <span className="font-semibold text-ink">{stats.currentStreak} days</span>
    </div>
    <div className="flex justify-between rounded-lg border border-glass-edge bg-glass px-3 py-2">
      <span className="text-ink-soft">Best streak</span>
      <span className="font-semibold text-ink">{stats.bestStreak} days</span>
    </div>
    <div className="flex justify-between rounded-lg border border-glass-edge bg-glass px-3 py-2">
      <span className="text-ink-soft">Perfect days</span>
      <span className="font-semibold text-gold">{stats.perfectDays}</span>
    </div>
  </div>
);

export const App = () => {
  const [today, setToday] = useState<TodayResponse | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | undefined>(undefined);
  const [practiceBoard, setPracticeBoard] = useState<
    PublicBoard | undefined
  >(undefined);
  const [practiceSolved, setPracticeSolved] = useState(false);
  const [practiceTimeMs, setPracticeTimeMs] = useState(0);
  const [mirrors, setMirrors] = useState<Mirror[]>([]);
  const [moves, setMoves] = useState(0);
  const [removeMode, setRemoveMode] = useState(false);
  const [shakeCell, setShakeCell] = useState<string | undefined>(undefined);
  const [lastPlaced, setLastPlaced] = useState<string | undefined>(undefined);
  const [result, setResult] = useState<GameResult | undefined>(undefined);
  const [finishing, setFinishing] = useState(false);
  const [shareState, setShareState] = useState<
    'idle' | 'sharing' | 'shared' | 'copied' | 'failed'
  >('idle');
  const [tab, setTab] = useState<Tab>('leaderboard');
  const [showHowTo, setShowHowTo] = useState(() => {
    // First visit only: read once at mount, never in an effect.
    try {
      return window.localStorage.getItem(HOWTO_KEY) === null;
    } catch {
      return false;
    }
  });
  const [stats, setStats] = useState<TodayResponse['stats'] | undefined>(
    undefined
  );
  // Bumped after every finish: the leaderboard panels re-fetch, and
  // /today is re-read for the light log + mood. Without this the panels
  // keep showing the pre-finish empty state after a solve.
  const [communityRefresh, setCommunityRefresh] = useState(0);
  const startTimeRef = useRef<number | undefined>(undefined);
  const prevLitRef = useRef(0);

  // The wire carries no par/optimal; re-add them as undefined so the
  // tracer and the board view keep working on one Board type.
  const publicBoard = practiceBoard ?? today?.board;
  const board: Board | undefined = useMemo(
    () =>
      publicBoard === undefined
        ? undefined
        : { ...publicBoard, par: undefined, optimal: undefined },
    [publicBoard]
  );
  const isPractice = practiceBoard !== undefined;
  const finished = result !== undefined || today?.alreadyPlayed === true;
  const displayResult = result ?? today?.previousResult;

  const trace = useMemo(
    () =>
      board === undefined
        ? undefined
        : traceBoard(board, mirrors),
    [board, mirrors]
  );
  const litCount = trace?.litCrystals.filter(Boolean).length ?? 0;
  const allLit = trace?.allLit ?? false;

  // The fetch itself: only async callbacks set state, so this is safe to
  // call from the mount effect. The retry button uses loadToday, which
  // resets the visible state first.
  const fetchTodayOnly = () => {
    void fetchToday()
      .then((response) => {
        setToday(response);
        setStats(response.stats);
        if (response.previousResult !== undefined) {
          setResult(response.previousResult);
        }
      })
      .catch((err: unknown) => {
        setLoadError(toErrorMessage(err));
      });
  };

  const loadToday = () => {
    setLoadError(undefined);
    setToday(undefined);
    setResult(undefined);
    setPracticeBoard(undefined);
    setPracticeSolved(false);
    setMirrors([]);
    setMoves(0);
    setRemoveMode(false);
    setShareState('idle');
    prevLitRef.current = 0;
    startTimeRef.current = undefined;
    fetchTodayOnly();
  };

  useEffect(() => {
    reportAppReady();
    fetchTodayOnly();
  }, []);

  // Chime + progress when a crystal lights.
  useEffect(() => {
    if (litCount > prevLitRef.current) {
      playChime();
      reportProgress(litCount / 3, 'crystal-lit', `${litCount} of 3 crystals lit`);
    }
    prevLitRef.current = litCount;
  }, [litCount]);

  const closeHowTo = () => {
    setShowHowTo(false);
    try {
      window.localStorage.setItem(HOWTO_KEY, '1');
    } catch {
      // Ignore storage failures.
    }
  };

  const shake = (key: string, message: string) => {
    setShakeCell(key);
    notify(message);
    window.setTimeout(() => setShakeCell(undefined), 200);
  };

  const onCellTap = (x: number, y: number) => {
    if (board === undefined || finished || practiceSolved) {
      return;
    }
    if (startTimeRef.current === undefined) {
      startTimeRef.current = Date.now();
      reportGameStart();
    }
    const key = `${x},${y}`;
    const existing = mirrors.find(
      (mirror) => mirror.x === x && mirror.y === y
    );
    let nextMirrors: Mirror[] | undefined;
    if (existing !== undefined) {
      if (removeMode) {
        nextMirrors = mirrors.filter((mirror) => mirror !== existing);
        setLastPlaced(undefined);
      } else {
        nextMirrors = mirrors.map((mirror) =>
          mirror === existing
            ? {
                ...mirror,
                orientation: mirror.orientation === '/' ? '\\' : '/',
              }
            : mirror
        );
        setLastPlaced(key);
      }
    } else {
      if (!isLegalMirrorCell(board, x, y)) {
        shake(key, 'Crystals hold light, not mirrors — pick an empty cell.');
        return;
      }
      if (mirrors.length >= board.inventory) {
        shake(key, 'No mirrors left — remove one first.');
        return;
      }
      nextMirrors = [...mirrors, { x, y, orientation: '/' }];
      setLastPlaced(key);
      if (removeMode) {
        setRemoveMode(false);
      }
    }
    setMirrors(nextMirrors);
    setMoves(moves + 1);
    // Practice solve: detected here, in the event handler — the board is
    // solved the moment the new layout lights all 3 crystals.
    if (isPractice && !practiceSolved) {
      if (traceBoard(board, nextMirrors).allLit) {
        setPracticeSolved(true);
        setPracticeTimeMs(
          startTimeRef.current === undefined
            ? 0
            : Date.now() - startTimeRef.current
        );
        playSolve();
      }
    }
  };

  const onFinish = () => {
    if (board === undefined || !allLit || finishing || result !== undefined) {
      return;
    }
    setFinishing(true);
    const timeMs =
      startTimeRef.current === undefined
        ? 0
        : Date.now() - startTimeRef.current;
    void submitFinish({
      mirrors,
      moves,
      timeMs,
      anonId: getAnonId(),
    })
      .then((response) => {
        setFinishing(false);
        if (response.result !== undefined) {
          setResult(response.result);
          if (response.stats !== undefined) {
            setStats(response.stats);
          }
          setCommunityRefresh((key) => key + 1);
          fetchTodayOnly();
          playSolve();
          reportGameEnd(response.perfect, response.score);
        }
      })
      .catch((err: unknown) => {
        setFinishing(false);
        notify(toErrorMessage(err));
      });
  };

  const onShare = () => {
    if (displayResult === undefined) {
      return;
    }
    setShareState('sharing');
    reportInteraction('share', 'result shared');
    void postShareComment({ text: displayResult.shareText })
      .then(async (response) => {
        if (response.ok) {
          setShareState('shared');
          return;
        }
        const copied = await copyText(displayResult.shareText);
        setShareState(copied ? 'copied' : 'failed');
        if (!copied) {
          notify(response.reason ?? 'Could not share your result.');
        }
      })
      .catch(async () => {
        const copied = await copyText(displayResult.shareText);
        setShareState(copied ? 'copied' : 'failed');
      });
  };

  const startPractice = () => {
    const seed = `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
    void fetchPractice(seed)
      .then((response) => {
        setPracticeBoard(response.board);
        setPracticeSolved(false);
        setPracticeTimeMs(0);
        setMirrors([]);
        setMoves(0);
        setRemoveMode(false);
        setShareState('idle');
        prevLitRef.current = 0;
        startTimeRef.current = undefined;
      })
      .catch((err: unknown) => {
        notify(toErrorMessage(err));
      });
  };

  const backToToday = () => {
    setPracticeBoard(undefined);
    setPracticeSolved(false);
    setMirrors([]);
    setMoves(0);
    setRemoveMode(false);
    prevLitRef.current = 0;
    startTimeRef.current = undefined;
  };

  if (loadError !== undefined) {
    return <ErrorState message={loadError} onRetry={loadToday} />;
  }
  if (today === undefined || board === undefined || trace === undefined) {
    return <LoadingState />;
  }

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'streaks', label: 'Streaks' },
    { id: 'yesterday', label: 'Yesterday' },
    { id: 'stats', label: 'Stats' },
  ];

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[560px] flex-col gap-4 bg-glass-deep px-4 py-4">
      {showHowTo ? <HowToOverlay onClose={closeHowTo} /> : null}

      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-glass-deep py-1">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wide text-ink">
            💡 Lumen
          </h1>
          <p className="font-body text-sm text-ink-soft">
            {isPractice
              ? `Practice · ${difficultyLabel(board.difficulty)}`
              : `Day #${board.gameNumber} · ${difficultyLabel(board.difficulty)} · ${formatDate(board.date)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {today.streak > 0 && !isPractice ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-gold bg-glass px-3 py-1.5 font-display text-xs font-bold text-gold">
              <Flame />
              {today.streak}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setShowHowTo(true)}
            className="cursor-pointer rounded-full border border-glass-edge bg-glass px-3 py-1.5 font-display text-xs font-bold text-ink-soft transition hover:text-ink"
          >
            How to play
          </button>
        </div>
      </header>

      <p className="-mt-2 text-center font-body text-base text-ink-soft">
        One board. One beam. Three crystals. How few mirrors can you do it
        with?
      </p>

      <BoardView
        board={board}
        mirrors={mirrors}
        segments={trace.segments}
        litCrystals={trace.litCrystals}
        solved={allLit}
        disabled={isPractice ? practiceSolved : finished}
        shakeCell={shakeCell}
        lastPlaced={lastPlaced}
        onCellTap={onCellTap}
      />

      {!isPractice && !finished ? (
        <MirrorTray
          inventory={board.inventory}
          mirrorsUsed={mirrors.length}
          crystalsLit={litCount}
          removeMode={removeMode}
          onToggleRemove={() => setRemoveMode(!removeMode)}
          finished={false}
          finishing={finishing}
          showFinish
          onFinish={onFinish}
        />
      ) : null}
      {isPractice && !practiceSolved ? (
        <MirrorTray
          inventory={board.inventory}
          mirrorsUsed={mirrors.length}
          crystalsLit={litCount}
          removeMode={removeMode}
          onToggleRemove={() => setRemoveMode(!removeMode)}
          finished={false}
          finishing={false}
          showFinish={false}
          onFinish={onFinish}
        />
      ) : null}

      {isPractice && practiceSolved ? (
        <div className="animate-stamp-in flex flex-col gap-3 rounded-xl border border-beam-cyan/40 bg-glass p-5 text-center">
          <p className="font-display text-lg font-bold text-ink">
            Practice board solved — {mirrors.length} mirrors in{' '}
            {formatDuration(practiceTimeMs)}.
          </p>
          <p className="font-body text-sm text-ink-soft">
            Unranked: nothing was recorded. Try another one, or come back
            for today’s board.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={startPractice}
              className="flex-1 cursor-pointer rounded-full bg-beam-cyan px-4 py-3 font-display text-base font-bold text-glass-deep transition hover:brightness-110 active:scale-95"
            >
              New practice board
            </button>
            <button
              type="button"
              onClick={backToToday}
              className="flex-1 cursor-pointer rounded-full border border-glass-edge bg-glass px-4 py-3 font-display text-base font-bold text-ink transition hover:bg-glass-raised active:scale-95"
            >
              Back to today
            </button>
          </div>
        </div>
      ) : null}

      {isPractice ? (
        <button
          type="button"
          onClick={backToToday}
          className="cursor-pointer self-center font-display text-sm font-bold text-beam-cyan underline-offset-2 hover:underline"
        >
          Back to today’s board
        </button>
      ) : null}

      {displayResult !== undefined && !isPractice ? (
        <ResultScreen
          result={displayResult}
          shareState={shareState}
          onShare={onShare}
          onPractice={startPractice}
        />
      ) : null}

      {finished && !isPractice ? (
        <p className="text-center font-body text-sm text-ink-soft">
          You already lit today’s board — come back at midnight UTC for a
          new one, or warm up on a practice board.
        </p>
      ) : null}

      {!isPractice ? (
        <>
          <MoodMeter mood={today.mood} />
          <section aria-label="Light log">
            <h2 className="mb-2 font-display text-lg font-bold text-ink">
              Light log
            </h2>
            <LightLogPanel log={today.lightLog} />
          </section>
        </>
      ) : null}

      <section aria-label="Community">
        <div
          className="mb-2 flex gap-1 overflow-x-auto"
          role="tablist"
          aria-label="Community panels"
        >
          {tabs.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={tab === entry.id}
              onClick={() => {
                setTab(entry.id);
                if (entry.id === 'stats' && stats === undefined) {
                  void fetchStats()
                    .then((response) => setStats(response.stats))
                    .catch(() => undefined);
                }
              }}
              className={[
                'cursor-pointer whitespace-nowrap rounded-full px-4 py-2 font-display text-sm font-bold transition',
                tab === entry.id
                  ? 'bg-beam-cyan text-glass-deep'
                  : 'border border-glass-edge bg-glass text-ink-soft',
              ].join(' ')}
            >
              {entry.label}
            </button>
          ))}
        </div>
        {tab === 'leaderboard' ? (
          <LeaderboardPanel refreshKey={communityRefresh} />
        ) : null}
        {tab === 'streaks' ? (
          <StreakLeaderboardPanel refreshKey={communityRefresh} />
        ) : null}
        {tab === 'yesterday' ? <YesterdayPanel /> : null}
        {tab === 'stats' && stats !== undefined ? (
          <StatsTab stats={stats} />
        ) : tab === 'stats' ? (
          <div className="h-24 animate-pulse rounded-xl bg-glass" />
        ) : null}
      </section>

      {!isPractice && !finished ? (
        <button
          type="button"
          onClick={startPractice}
          className="cursor-pointer self-center font-display text-sm font-bold text-beam-cyan underline-offset-2 hover:underline"
        >
          Warm up on a practice board
        </button>
      ) : null}

      <footer className="mt-2 flex items-center justify-between border-t border-glass-edge pt-3 pb-2">
        <span className="font-body text-sm text-ink-soft">
          Next board in
        </span>
        <Countdown />
      </footer>
    </div>
  );
};
