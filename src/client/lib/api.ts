/**
 * Typed fetch wrappers for the game API. Every call returns the parsed JSON
 * body typed to the matching contract in `src/shared/api.ts`, and throws a
 * user-facing Error when the request fails.
 *
 * Anonymous players get a stable browser id (UUID in localStorage) that
 * rides on every request as the `x-lumen-anon` header, so their play
 * record and leaderboard row persist per browser without a Reddit login.
 * Logged-in players never send it.
 */
import type {
  FinishRequest,
  FinishResponse,
  LeaderboardResponse,
  PracticeResponse,
  ShareCommentRequest,
  ShareCommentResponse,
  SplashResponse,
  StatsResponse,
  StreakLeaderboardResponse,
  TodayResponse,
  YesterdayResponse,
} from '../../shared/api';

const ANON_ID_KEY = 'lumen:anon-id';

/** Stable browser id for anonymous play, or undefined when unavailable. */
export const getAnonId = (): string | undefined => {
  try {
    const stored = window.localStorage.getItem(ANON_ID_KEY);
    if (stored !== null && /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(stored)) {
      return stored;
    }
    const fresh =
      typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `anon-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
    window.localStorage.setItem(ANON_ID_KEY, fresh);
    return fresh;
  } catch {
    return undefined;
  }
};

/** User-facing message for a caught fetch error. */
export const toErrorMessage = (err: unknown): string =>
  err instanceof Error ? err.message : 'Something went wrong.';

const readErrorMessage = async (res: Response): Promise<string> => {
  try {
    const body: unknown = await res.json();
    if (
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof body.message === 'string' &&
      body.message.length > 0
    ) {
      return body.message;
    }
  } catch {
    // Fall through to the generic message below.
  }
  return `Request failed (${res.status})`;
};

const requestJson = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const anonId = getAnonId();
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: {
        ...(anonId !== undefined ? { 'x-lumen-anon': anonId } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new Error(
      'Could not reach the server. Check your connection and try again.'
    );
  }
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  return res.json();
};

const postJson = <T>(path: string, body: unknown): Promise<T> =>
  requestJson<T>(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const fetchToday = (): Promise<TodayResponse> =>
  requestJson<TodayResponse>('/api/today');

export const submitFinish = (body: FinishRequest): Promise<FinishResponse> =>
  postJson<FinishResponse>('/api/finish', body);

export const fetchPractice = (seed: string): Promise<PracticeResponse> =>
  requestJson<PracticeResponse>(`/api/practice?seed=${encodeURIComponent(seed)}`);

export const fetchLeaderboard = (): Promise<LeaderboardResponse> =>
  requestJson<LeaderboardResponse>('/api/leaderboard');

export const fetchStreakLeaderboard = (): Promise<StreakLeaderboardResponse> =>
  requestJson<StreakLeaderboardResponse>('/api/leaderboard/streaks');

export const fetchStats = (): Promise<StatsResponse> =>
  requestJson<StatsResponse>('/api/stats');

export const fetchYesterday = (): Promise<YesterdayResponse> =>
  requestJson<YesterdayResponse>('/api/yesterday');

export const postShareComment = (
  body: ShareCommentRequest
): Promise<ShareCommentResponse> =>
  postJson<ShareCommentResponse>('/api/share-comment', body);

export const fetchSplash = (): Promise<SplashResponse> =>
  requestJson<SplashResponse>('/api/splash');
