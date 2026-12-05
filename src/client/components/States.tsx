/**
 * Loading / error / empty states. Loading is a glass skeleton (never a
 * blank white screen); a server error never blanks the board — it shows
 * inline with a retry.
 */
export const LoadingState = () => (
  <div
    className="flex min-h-screen flex-col items-center justify-center gap-4 bg-glass-deep px-6"
    role="status"
    aria-label="Loading the board"
  >
    <div className="lumen-spinner" aria-hidden="true" />
    <p className="font-body text-base text-ink-soft">Bending the light…</p>
    <div className="h-64 w-full max-w-md animate-pulse rounded-xl bg-glass" />
  </div>
);

export const ErrorState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-glass-deep px-6 text-center">
    <p className="font-display text-xl font-bold text-ink">
      The light went out for a moment.
    </p>
    <p className="max-w-xs font-body text-base text-ink-soft">{message}</p>
    <button
      type="button"
      onClick={onRetry}
      className="cursor-pointer rounded-full bg-beam-cyan px-6 py-3 font-display text-base font-bold text-glass-deep transition hover:brightness-110 active:scale-95"
    >
      Try again
    </button>
  </div>
);

export const EmptyState = ({ message }: { message: string }) => (
  <p className="rounded-xl border border-glass-edge bg-glass px-4 py-6 text-center font-body text-base text-ink-soft">
    {message}
  </p>
);
