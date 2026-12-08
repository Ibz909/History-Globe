import { Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useCountries, type Country } from '../../features/countries/countryIndex';
import { searchCountries } from '../../features/countries/search';
import { useSearch } from '../../services/queries';
import type { ApiEventSummary } from '../../types/api';
import { formatEventDate } from '../../utils/eventDates';
import { CategoryBadge } from '../ui/CategoryBadge';
import { cx } from '../ui/cx';

type Option =
  | { kind: 'country'; country: Country; via: string | null }
  | { kind: 'event'; event: ApiEventSummary };

interface GlobalSearchProps {
  onSelectCountry: (country: Country) => void;
  onSelectEvent: (event: ApiEventSummary) => void;
  autoFocus?: boolean;
  className?: string;
}

const DEBOUNCE_MS = 200;

/**
 * One search for countries and events (SPEC §12), as a WAI-ARIA combobox with a grouped listbox.
 * Countries: local index, instant, alternative names. Events: API, debounced.
 */
export function GlobalSearch({
  onSelectCountry,
  onSelectEvent,
  autoFocus,
  className,
}: GlobalSearchProps) {
  const countries = useCountries();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-opt-${i}`;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(query.trim());
    }, DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [query]);
  const events = useSearch(debounced);

  const countryOptions = useMemo<Option[]>(
    () =>
      countries && query.trim()
        ? searchCountries(countries, query, 5).map((m) => ({
            kind: 'country' as const,
            country: m.country,
            via: m.via,
          }))
        : [],
    [countries, query],
  );
  const eventOptions = useMemo<Option[]>(
    () =>
      debounced.length >= 2 && debounced === query.trim()
        ? (events.data?.events ?? []).map((e) => ({ kind: 'event' as const, event: e }))
        : [],
    [events.data, debounced, query],
  );
  const options = [...countryOptions, ...eventOptions];
  const showList = open && query.trim().length > 0;
  const activeIndex = Math.min(active, Math.max(options.length - 1, 0));
  const waitingForEvents =
    query.trim().length >= 2 && (debounced !== query.trim() || events.isFetching);

  const choose = (option: Option) => {
    if (option.kind === 'country') onSelectCountry(option.country);
    else onSelectEvent(option.event);
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const n = options.length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (n) setActive((i) => (i + (event.key === 'ArrowDown' ? 1 : -1) + n) % n);
    } else if (event.key === 'Enter') {
      const option = options[activeIndex];
      if (showList && option) {
        event.preventDefault();
        choose(option);
      }
    } else if (event.key === 'Escape' && (showList || query)) {
      event.preventDefault();
      event.stopPropagation(); // don't also clear the map selection
      if (showList) setOpen(false);
      else setQuery('');
    }
  };

  const renderOption = (option: Option, index: number) => {
    const selected = index === activeIndex;
    const common = {
      id: optionId(index),
      role: 'option' as const,
      'aria-selected': selected,
      onMouseDown: (e: React.MouseEvent) => {
        e.preventDefault(); // keep focus; choose before blur closes the list
        choose(option);
      },
      onMouseMove: () => {
        setActive(index);
      },
      className: cx(
        'flex cursor-pointer items-center gap-3 px-3 py-2 text-sm',
        selected && 'bg-paper-sunken',
      ),
    };
    if (option.kind === 'country') {
      return (
        <li key={`c-${option.country.id}`} {...common}>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-ink">{option.country.name}</span>
            {option.via && (
              <span className="block truncate text-xs text-ink-muted">Also: {option.via}</span>
            )}
          </span>
          <span className="shrink-0 text-xs text-ink-muted">{option.country.subregion}</span>
        </li>
      );
    }
    const e = option.event;
    return (
      <li key={`e-${e.id}`} {...common}>
        <CategoryBadge category={e.category} size="sm" showLabel={false} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-ink first-letter:uppercase">
            {e.title}
          </span>
          <span className="block text-xs text-ink-muted">{formatEventDate(e.start, e.end)}</span>
        </span>
      </li>
    );
  };

  return (
    <div className={cx('relative', className)}>
      <label htmlFor={id} className="sr-only">
        Search countries and events
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted"
      />
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && options.length ? optionId(activeIndex) : undefined}
        autoComplete="off"
        spellCheck={false}
        autoFocus={autoFocus}
        placeholder="Search countries and events"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => {
          setOpen(true);
        }}
        onBlur={() => {
          setOpen(false);
        }}
        onKeyDown={onKeyDown}
        className="h-11 w-full rounded-md border border-rule bg-paper-raised pr-10 pl-9 text-base text-ink placeholder:text-ink-muted focus-visible:border-focus lg:h-9 lg:text-sm"
      />
      {query && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setQuery('');
            inputRef.current?.focus();
          }}
          className="absolute top-1/2 right-1 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-sm text-ink-muted hover:text-ink lg:size-8"
        >
          <X aria-hidden className="size-4" />
        </button>
      )}

      <div
        hidden={!showList}
        className="absolute inset-x-0 top-full z-40 mt-1 max-h-[70vh] overflow-y-auto rounded-md border border-rule bg-paper-raised py-1 shadow-panel lg:min-w-96"
      >
        <ul id={listId} role="listbox" aria-label="Search results">
          {countryOptions.length > 0 && (
            <li role="presentation">
              <p className="px-3 pt-1.5 pb-1 text-xs font-semibold tracking-[var(--tracking-caps)] text-ink-muted uppercase">
                Countries
              </p>
              <ul role="group" aria-label="Countries">
                {countryOptions.map((o, i) => renderOption(o, i))}
              </ul>
            </li>
          )}
          {eventOptions.length > 0 && (
            <li role="presentation">
              <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-[var(--tracking-caps)] text-ink-muted uppercase">
                Events
              </p>
              <ul role="group" aria-label="Events">
                {eventOptions.map((o, i) => renderOption(o, countryOptions.length + i))}
              </ul>
            </li>
          )}
        </ul>
        {waitingForEvents && <p className="px-3 py-2 text-xs text-ink-muted">Searching events…</p>}
        {!waitingForEvents && options.length === 0 && (
          <p className="px-3 py-2.5 text-sm text-ink-muted">
            Nothing matches “{query.trim()}”. Try another spelling or a shorter word.
          </p>
        )}
        {events.isError && (
          <p className="px-3 py-2 text-xs text-danger">Event search is unavailable right now.</p>
        )}
      </div>
      <p role="status" className="sr-only">
        {showList && !waitingForEvents
          ? `${countryOptions.length} countries and ${eventOptions.length} events found`
          : ''}
      </p>
    </div>
  );
}
