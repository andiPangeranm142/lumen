/**
 * The light log: the last 20 solves today, anonymous — "Someone lit all
 * 3 crystals with 4 mirrors · 2m ago". Real data only, never hardcoded.
 */
import type { LightLogEntry } from '../../shared/api';
import { formatAgo } from '../lib/format';

export const LightLogPanel = ({ log }: { log: LightLogEntry[] }) => {
  if (log.length === 0) {
    return (
      <p className="rounded-xl border border-glass-edge bg-glass px-4 py-6 text-center font-body text-base text-ink-soft">
        No one has lit the board yet — be the first to bend the light.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-1">
      {log.map((entry, index) => (
        <li
          key={`${entry.at}-${index}`}
          className="flex items-center justify-between rounded-lg border border-glass-edge bg-glass px-3 py-2 font-body text-base"
        >
          <span className="text-ink">
            Someone lit all 3 crystals with {entry.mirrorsUsed} mirrors
            {entry.mirrorsUsed <= entry.par ? (
              <span className="ml-2 font-display text-xs font-bold text-gold">
                ✦ AT PAR
              </span>
            ) : null}
          </span>
          <span className="shrink-0 pl-2 text-sm tabular-nums text-ink-soft">
            {formatAgo(entry.at)}
          </span>
        </li>
      ))}
    </ul>
  );
};
