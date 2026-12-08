import { ChevronLeft, RotateCcw } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { CATEGORIES } from '../../features/events/categories';
import { PERIOD_PRESETS } from '../../features/events/periods';
import type { HistoricalEvent } from '../../types/event';
import { Button } from '../ui/Button';
import { CategoryBadge } from '../ui/CategoryBadge';
import { FilterChip, ToggleChip } from '../ui/Chip';
import { IconButton } from '../ui/IconButton';
import { SearchField } from '../ui/SearchField';

interface FilterPanelProps {
  events: readonly HistoricalEvent[];
  /** Country search: works now (Phase 3), unlike the event filters below. */
  countrySearch?: ReactNode;
  onCollapse?: () => void;
}

/**
 * Phase 2: static layout. The controls are disabled (filters arrive in Phase 6) and say so,
 * so nothing looks like it works when it doesn't.
 */
export function FilterPanel({ events, countrySearch, onCollapse }: FilterPanelProps) {
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of events) m.set(e.category, (m.get(e.category) ?? 0) + 1);
    return m;
  }, [events]);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-3">
        <h2 className="text-lg">Find events</h2>
        {onCollapse && (
          <IconButton label="Hide filters" onClick={onCollapse}>
            <ChevronLeft aria-hidden className="size-4" />
          </IconButton>
        )}
      </div>
      {countrySearch && <div className="px-5 pb-4">{countrySearch}</div>}
      <p className="mx-5 mb-3 border-l-2 border-bronze pl-3 text-xs text-ink-muted">
        Event search and filters are switched off until real data arrives.
      </p>

      <fieldset disabled className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 pb-5">
        <legend className="sr-only">Filters (not active yet)</legend>
        <SearchField
          label="Search events (not active yet)"
          placeholder="Search events, places, people"
          value=""
          onChange={() => undefined}
        />

        <section aria-labelledby="period-h" className="space-y-2.5">
          <div className="flex items-baseline justify-between">
            <h3 id="period-h" className="font-sans text-sm font-semibold">
              Period
            </h3>
            <span className="text-xs text-ink-muted">Approximate, varies by region</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PERIOD_PRESETS.map((p) => (
              <ToggleChip key={p.id} pressed={false}>
                {p.label}
              </ToggleChip>
            ))}
          </div>
        </section>

        <section aria-labelledby="cat-h" className="space-y-1">
          <h3 id="cat-h" className="mb-2 font-sans text-sm font-semibold">
            Categories
          </h3>
          <ul className="divide-y divide-rule/70">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <label className="flex h-10 items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    defaultChecked
                    className="size-4 accent-[var(--color-ink)]"
                  />
                  <CategoryBadge category={c.id} size="sm" showLabel={false} decorative />
                  <span className="flex-1 text-ink">{c.label}</span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {counts.get(c.id) ?? 0}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="active-h" className="space-y-2">
          <h3 id="active-h" className="font-sans text-sm font-semibold">
            Active filters
          </h3>
          <div className="flex flex-wrap gap-1.5">
            <FilterChip label="All periods" />
            <FilterChip label="All regions" />
          </div>
        </section>
      </fieldset>

      <div className="flex items-center justify-between border-t border-rule px-5 py-3">
        <p className="text-sm text-ink-muted">
          <span className="font-semibold text-ink tabular-nums">{events.length}</span> sample events
        </p>
        <Button variant="quiet" disabled icon={<RotateCcw aria-hidden className="size-4" />}>
          Reset
        </Button>
      </div>
    </div>
  );
}
