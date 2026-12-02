import { Link } from 'react-router';
import { bordersCaption, inCoverage, type BordersYear } from '../../features/map/historicalBorders';

/** Says which year the historical borders show, how reliable they are and where they come from. */
export function HistoricalLegend({ at }: { at: BordersYear | null }) {
  const { title, detail } = bordersCaption(at);
  const showing = at !== null && inCoverage(at.year);
  return (
    <section
      aria-label="Historical borders"
      className="max-w-xs rounded-md border border-rule bg-paper-raised/95 px-3 py-2 text-sm shadow-panel"
    >
      <p aria-live="polite" className="font-semibold">
        {title}
      </p>
      <p className="text-xs text-ink-muted">{detail}</p>
      {showing && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
          <span
            aria-hidden
            className="inline-block h-0 w-4 border-t border-map-border opacity-50"
          />
          Modern borders, dimmed
        </p>
      )}
      <p className="mt-1 text-xs text-ink-muted">
        <Link to="/sources" className="underline underline-offset-2">
          Cliopatria · Pleiades
        </Link>
      </p>
    </section>
  );
}
