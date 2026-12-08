import { ChevronLeft, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CATEGORIES, getCategory } from '../../features/events/categories';
import { PERIOD_PRESETS } from '../../features/events/periods';
import {
  CONTINENTS,
  activePreset,
  hasFilters,
  presetRange,
  type Continent,
  type EventFilters,
} from '../../features/filters/filterUrlState';
import type { CategoryId } from '../../types/event';
import { formatYear } from '../../utils/years';
import { Button } from '../ui/Button';
import { CategoryBadge } from '../ui/CategoryBadge';
import { FilterChip, ToggleChip } from '../ui/Chip';
import { IconButton } from '../ui/IconButton';
import { SearchField } from '../ui/SearchField';
import { YearRangeInput } from './YearRangeInput';

interface FilterPanelProps {
  filters: EventFilters;
  onChange: (patch: Partial<EventFilters>) => void;
  onReset: () => void;
  /** Matching events (null while the first result is loading). */
  total: number | null;
  loading: boolean;
  /** Events per category in the whole dataset. */
  categoryCounts: Partial<Record<CategoryId, number>>;
  countryName: (id: string) => string;
  onCollapse?: () => void;
}

/** Filters combine; every change is written to the URL by the page (CLAUDE.md). */
export function FilterPanel({
  filters,
  onChange,
  onReset,
  total,
  loading,
  categoryCounts,
  countryName,
  onCollapse,
}: FilterPanelProps) {
  // Text filter: typed locally, written to the URL after a short pause.
  const [text, setText] = useState(filters.q);
  const [lastQ, setLastQ] = useState(filters.q);
  if (lastQ !== filters.q) {
    setLastQ(filters.q);
    setText(filters.q);
  }
  useEffect(() => {
    if (text.trim() === filters.q) return;
    const timer = window.setTimeout(() => {
      onChange({ q: text.trim() });
    }, 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [text, filters.q, onChange]);

  const preset = activePreset(filters);
  const toggleCategory = (id: CategoryId) => {
    onChange({
      categories: filters.categories.includes(id)
        ? filters.categories.filter((c) => c !== id)
        : [...filters.categories, id],
    });
  };

  const chips: { key: string; label: string; remove: () => void }[] = [];
  if (filters.from !== null || filters.to !== null) {
    const label = preset
      ? preset.label
      : `${filters.from === null ? 'Any' : formatYear(filters.from)} – ${
          filters.to === null ? 'now' : formatYear(filters.to)
        }`;
    chips.push({
      key: 'years',
      label,
      remove: () => {
        onChange({ from: null, to: null });
      },
    });
  }
  for (const id of filters.categories) {
    chips.push({
      key: `cat-${id}`,
      label: getCategory(id).label,
      remove: () => {
        toggleCategory(id);
      },
    });
  }
  if (filters.continent) {
    chips.push({
      key: 'cont',
      label: filters.continent,
      remove: () => {
        onChange({ continent: null });
      },
    });
  }
  if (filters.country) {
    chips.push({
      key: 'country',
      label: `In ${countryName(filters.country)}`,
      remove: () => {
        onChange({ country: null });
      },
    });
  }
  if (filters.q) {
    chips.push({
      key: 'q',
      label: `“${filters.q}”`,
      remove: () => {
        onChange({ q: '' });
      },
    });
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-5 pt-4 pb-3">
        <h2 className="text-lg">Filter events</h2>
        {onCollapse && (
          <IconButton label="Hide filters" onClick={onCollapse}>
            <ChevronLeft aria-hidden className="size-4" />
          </IconButton>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 pb-5">
        <SearchField
          label="Filter events by text"
          placeholder="Words in titles and descriptions"
          value={text}
          onChange={setText}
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
              <ToggleChip
                key={p.id}
                pressed={preset?.id === p.id}
                onToggle={() => {
                  onChange(preset?.id === p.id ? { from: null, to: null } : presetRange(p));
                }}
              >
                {p.label}
              </ToggleChip>
            ))}
          </div>
          <YearRangeInput
            from={filters.from}
            to={filters.to}
            onApply={(range) => {
              onChange(range);
            }}
          />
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
                    checked={filters.categories.includes(c.id)}
                    onChange={() => {
                      toggleCategory(c.id);
                    }}
                    className="size-4 accent-[var(--color-ink)]"
                  />
                  <CategoryBadge category={c.id} size="sm" showLabel={false} decorative />
                  <span className="flex-1 text-ink">{c.label}</span>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {categoryCounts[c.id] ?? 0}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="pt-1 text-xs text-ink-muted">None ticked = all categories.</p>
        </section>

        <section aria-labelledby="cont-h" className="space-y-2">
          <h3 id="cont-h" className="font-sans text-sm font-semibold">
            <label htmlFor="continent-filter">Continent</label>
          </h3>
          <select
            id="continent-filter"
            value={filters.continent ?? ''}
            onChange={(e) => {
              onChange({ continent: (e.target.value || null) as Continent | null });
            }}
            className="h-10 w-full rounded-md border border-rule bg-paper-raised px-2.5 text-sm text-ink"
          >
            <option value="">All continents</option>
            {CONTINENTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <p className="text-xs text-ink-muted">
            To filter by country, select it on the map and choose “Filter to this country”.
          </p>
        </section>

        {chips.length > 0 && (
          <section aria-labelledby="active-h" className="space-y-2">
            <h3 id="active-h" className="font-sans text-sm font-semibold">
              Active filters
            </h3>
            <ul className="flex flex-wrap gap-1.5">
              {chips.map((chip) => (
                <li key={chip.key}>
                  <FilterChip label={chip.label} onRemove={chip.remove} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-rule px-5 py-3">
        <p className="text-sm text-ink-muted" role="status" aria-live="polite">
          {total === null ? (
            'Loading events…'
          ) : (
            <>
              <span className="font-semibold text-ink tabular-nums">{total}</span>{' '}
              {total === 1 ? 'event' : 'events'}
              {hasFilters(filters) ? ' match' : ''}
              {loading ? ' · updating…' : ''}
            </>
          )}
        </p>
        <Button
          variant="quiet"
          disabled={!hasFilters(filters)}
          onClick={onReset}
          icon={<RotateCcw aria-hidden className="size-4" />}
        >
          Reset all
        </Button>
      </div>
    </div>
  );
}
