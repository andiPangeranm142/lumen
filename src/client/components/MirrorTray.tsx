/**
 * The mirror tray: mirrors left (dots), the Remove toggle, the live
 * crystal count, and the "Light it up" finish button. The finish button
 * is disabled until all 3 crystals are lit, with the reason shown.
 */
type MirrorTrayProps = {
  inventory: number;
  mirrorsUsed: number;
  crystalsLit: number;
  removeMode: boolean;
  onToggleRemove: () => void;
  finished: boolean;
  finishing: boolean;
  /** Practice mode has no finish: solving is automatic, so hide the button. */
  showFinish: boolean;
  onFinish: () => void;
};

export const MirrorTray = ({
  inventory,
  mirrorsUsed,
  crystalsLit,
  removeMode,
  onToggleRemove,
  finished,
  finishing,
  showFinish,
  onFinish,
}: MirrorTrayProps) => {
  const mirrorsLeft = inventory - mirrorsUsed;
  const allLit = crystalsLit === 3;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" aria-label={`${mirrorsLeft} mirrors left`}>
          {Array.from({ length: inventory }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`h-2.5 w-2.5 rounded-full ${
                index < mirrorsUsed ? 'bg-glass-edge' : 'bg-beam-cyan'
              }`}
            />
          ))}
          <span className="ml-1 font-body text-sm text-ink-soft">
            {mirrorsLeft} {mirrorsLeft === 1 ? 'mirror' : 'mirrors'} left
          </span>
        </div>
        <span className="font-display text-sm font-bold text-ink">
          {crystalsLit} / 3 lit
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleRemove}
          disabled={finished || mirrorsUsed === 0}
          aria-pressed={removeMode}
          className={[
            'cursor-pointer rounded-full border px-4 py-2.5 font-display text-sm font-bold transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40',
            removeMode
              ? 'border-danger bg-danger/20 text-danger'
              : 'border-glass-edge bg-glass text-ink',
          ].join(' ')}
        >
          Remove
        </button>
        {showFinish ? (
          <button
            type="button"
            onClick={onFinish}
            disabled={finished || finishing || !allLit}
            className="flex-1 cursor-pointer rounded-full bg-gold px-4 py-2.5 font-display text-base font-bold text-glass-deep shadow-lg transition hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {finishing ? 'Lighting…' : 'Light it up'}
          </button>
        ) : null}
      </div>
      {showFinish && !finished && !allLit ? (
        <p className="text-center font-body text-sm text-ink-soft">
          Light all 3 crystals first
        </p>
      ) : null}
      {removeMode && !finished ? (
        <p className="text-center font-body text-sm text-danger">
          Remove mode: tap a placed mirror to take it back.
        </p>
      ) : null}
    </div>
  );
};
