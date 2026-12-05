/**
 * The 6x6 board: a grid of real buttons with an SVG beam layer drawn over
 * it. The beam comes from the tracer's segment list and re-renders on
 * every placement/rotation, so the player sees exactly what each move
 * does. Color is never the only signal: each crystal carries a letter
 * (C/M/A) and each source carries a direction arrow.
 */
import type { BeamColor, BeamSegment, Board, Mirror } from '../../shared/game';
import { BOARD_SIZE, cellKey } from '../../shared/game';

const BEAM_HEX: Record<BeamColor, string> = {
  cyan: '#22d3ee',
  magenta: '#f472b6',
  amber: '#fbbf24',
};

const CRYSTAL_LETTER: Record<BeamColor, string> = {
  cyan: 'C',
  magenta: 'M',
  amber: 'A',
};

const CELL_PCT = 100 / BOARD_SIZE;

const center = (n: number): number => n * 100 + 50;

type BoardProps = {
  board: Board;
  mirrors: Mirror[];
  /** The tracer's live segments for the current mirror layout. */
  segments: BeamSegment[];
  /** Lit flags for the board's crystals, in board order. */
  litCrystals: boolean[];
  /** True once all 3 crystals are lit (beam shimmers once). */
  solved: boolean;
  /** Cells are read-only after finishing. */
  disabled: boolean;
  /** "x,y" of the cell that just failed (illegal placement), to shake once. */
  shakeCell: string | undefined;
  /** "x,y" of the mirror placed most recently (gold edge). */
  lastPlaced: string | undefined;
  onCellTap: (x: number, y: number) => void;
};

const SourceGlyph = ({ color, dir }: { color: BeamColor; dir: string }) => {
  const rotation =
    dir === 'right' ? 90 : dir === 'down' ? 180 : dir === 'left' ? 270 : 0;
  return (
    <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
      <circle cx="20" cy="20" r="13" fill={BEAM_HEX[color]} opacity="0.25" />
      <circle cx="20" cy="20" r="8" fill={BEAM_HEX[color]} />
      <g transform={`rotate(${rotation} 20 20)`}>
        <path d="M20 8 L25 18 L15 18 Z" fill="#062a2e" />
      </g>
    </svg>
  );
};

const CrystalGlyph = ({
  color,
  lit,
}: {
  color: BeamColor;
  lit: boolean;
}) => (
  <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
    <polygon
      points="20,4 36,20 20,36 4,20"
      fill={lit ? '#f8fafc' : 'none'}
      stroke={lit ? '#f8fafc' : BEAM_HEX[color]}
      strokeWidth="2.5"
    />
    <text
      x="20"
      y="25"
      textAnchor="middle"
      fontSize="13"
      fontWeight="700"
      fill={lit ? '#062a2e' : BEAM_HEX[color]}
    >
      {CRYSTAL_LETTER[color]}
    </text>
  </svg>
);

export const BoardView = ({
  board,
  mirrors,
  segments,
  litCrystals,
  solved,
  disabled,
  shakeCell,
  lastPlaced,
  onCellTap,
}: BoardProps) => {
  const mirrorMap = new Map<string, Mirror>();
  for (const mirror of mirrors) {
    mirrorMap.set(cellKey(mirror.x, mirror.y), mirror);
  }
  const crystalMap = new Map<string, { color: BeamColor; lit: boolean }>();
  board.crystals.forEach((crystal, index) => {
    crystalMap.set(cellKey(crystal.x, crystal.y), {
      color: crystal.color,
      lit: litCrystals[index] ?? false,
    });
  });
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

  const litCount = litCrystals.filter(Boolean).length;
  const cells = [];
  for (let y = 0; y < BOARD_SIZE; y++) {
    for (let x = 0; x < BOARD_SIZE; x++) {
      const key = cellKey(x, y);
      const mirror = mirrorMap.get(key);
      const crystal = crystalMap.get(key);
      const source = sourceMap.get(key);
      const filterColor = filterMap.get(key);
      const isBlocker = blockerSet.has(key);
      const isSplitter = splitterKey !== undefined && key === splitterKey;
      const label = source
        ? `Light source, ${source.color}, facing ${source.dir}`
        : crystal
          ? `Crystal ${CRYSTAL_LETTER[crystal.color]}, ${crystal.lit ? 'lit' : 'unlit'}`
          : isBlocker
            ? 'Blocker — the beam stops here'
            : isSplitter
              ? 'Splitter — the beam continues and splits'
              : filterColor !== undefined
                ? `Filter — the beam turns ${filterColor}`
                : mirror
                  ? `Mirror ${mirror.orientation} — tap to rotate`
                  : `Empty cell ${x + 1}, ${y + 1} — tap to place a mirror`;
      cells.push(
        <button
          key={key}
          type="button"
          disabled={disabled}
          onClick={() => onCellTap(x, y)}
          aria-label={label}
          className={[
            'absolute flex items-center justify-center rounded-md border border-glass-edge bg-glass transition-colors',
            disabled ? 'cursor-default' : 'cursor-pointer hover:bg-glass-raised',
            shakeCell === key ? 'animate-shake border-danger' : '',
            mirror !== undefined && lastPlaced === key
              ? 'ring-2 ring-gold'
              : '',
          ].join(' ')}
          style={{
            left: `${x * CELL_PCT}%`,
            top: `${y * CELL_PCT}%`,
            width: `${CELL_PCT}%`,
            height: `${CELL_PCT}%`,
          }}
        >
          {source !== undefined ? (
            <SourceGlyph color={source.color} dir={source.dir} />
          ) : crystal !== undefined ? (
            <span className={crystal.lit ? 'animate-crystal-pulse' : ''}>
              <CrystalGlyph color={crystal.color} lit={crystal.lit} />
            </span>
          ) : isBlocker ? (
            <span
              className="block h-7 w-7 rounded-sm bg-glass-raised"
              aria-hidden="true"
            />
          ) : isSplitter ? (
            <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
              <circle cx="20" cy="20" r="12" fill="none" stroke="#eaf6f4" strokeWidth="2" />
              <path d="M20 6 v6 M20 28 v6 M6 20 h6 M28 20 h6" stroke="#eaf6f4" strokeWidth="2" />
            </svg>
          ) : filterColor !== undefined ? (
            <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
              <circle cx="20" cy="20" r="11" fill="none" stroke={BEAM_HEX[filterColor]} strokeWidth="3" />
              <circle cx="20" cy="20" r="4" fill={BEAM_HEX[filterColor]} />
            </svg>
          ) : mirror !== undefined ? (
            <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden="true">
              <line
                x1={mirror.orientation === '/' ? 8 : 32}
                y1="32"
                x2={mirror.orientation === '/' ? 32 : 8}
                y2="8"
                stroke="#eaf6f4"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          ) : null}
        </button>
      );
    }
  }

  return (
    <div
      role="group"
      aria-label={`Light board, ${litCount} of 3 crystals lit`}
      className="relative aspect-square w-full overflow-hidden rounded-xl border border-glass-edge bg-glass"
    >
      {cells}
      <svg
        viewBox="0 0 600 600"
        className={`pointer-events-none absolute inset-0 h-full w-full ${solved ? 'animate-beam-shimmer' : ''}`}
        aria-hidden="true"
      >
        {segments.map((segment, index) => (
          // NOTE: no SVG filter here on purpose. A glow filter
          // (feGaussianBlur + feMerge) on the group made the whole beam
          // invisible in Chromium (verified by pixel count: 88 amber px
          // with the filter vs 1523 px without it, same solved board).
          // The 10px/0.3-opacity line IS the glow halo; the 3.5px line
          // is the core. Do not re-add a filter without a pixel check.
          <g key={index}>
            <line
              x1={center(segment.x1)}
              y1={center(segment.y1)}
              x2={center(segment.x2)}
              y2={center(segment.y2)}
              stroke={BEAM_HEX[segment.color]}
              strokeWidth="10"
              strokeLinecap="round"
              opacity="0.3"
            />
            <line
              x1={center(segment.x1)}
              y1={center(segment.y1)}
              x2={center(segment.x2)}
              y2={center(segment.y2)}
              stroke={BEAM_HEX[segment.color]}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </g>
        ))}
      </svg>
    </div>
  );
};
