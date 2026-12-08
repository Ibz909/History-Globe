import { Search, X } from 'lucide-react';
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { Country } from '../../features/countries/countryIndex';
import { useCountries } from '../../features/countries/countryIndex';
import { searchCountries } from '../../features/countries/search';
import { cx } from '../ui/cx';

interface CountrySearchProps {
  onSelect: (country: Country) => void;
  autoFocus?: boolean;
  className?: string;
}

/** Country autocomplete (WAI-ARIA 1.2 combobox with listbox popup). */
export function CountrySearch({ onSelect, autoFocus, className }: CountrySearchProps) {
  const countries = useCountries();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-opt-${i}`;

  const results = useMemo(
    () => (countries && query.trim() ? searchCountries(countries, query) : []),
    [countries, query],
  );
  const showList = open && query.trim().length > 0;
  const activeIndex = Math.min(active, Math.max(results.length - 1, 0));

  const choose = (country: Country) => {
    onSelect(country);
    setQuery(country.name);
    setOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setOpen(true);
        setActive((i) => (results.length ? (i + 1) % results.length : 0));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setOpen(true);
        setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
        break;
      case 'Enter': {
        const match = results[activeIndex];
        if (showList && match) {
          event.preventDefault();
          choose(match.country);
        }
        break;
      }
      case 'Escape':
        if (showList) {
          event.preventDefault();
          event.stopPropagation(); // don't also clear the map selection
          setOpen(false);
        } else if (query) {
          event.preventDefault();
          event.stopPropagation();
          setQuery('');
        }
        break;
    }
  };

  return (
    <div className={cx('relative', className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-ink">
        Find a country
      </label>
      <div className="relative">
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
          aria-activedescendant={showList && results.length ? optionId(activeIndex) : undefined}
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          placeholder={countries ? 'Name, alternative name or code' : 'Loading countries…'}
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
          className="h-11 w-full rounded-md border border-rule bg-paper-raised pr-10 pl-9 text-base text-ink placeholder:text-ink-muted focus-visible:border-focus lg:h-10 lg:text-sm"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear country search"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            className="absolute top-1/2 right-1 inline-flex size-9 -translate-y-1/2 items-center justify-center rounded-sm text-ink-muted hover:text-ink"
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </div>

      <ul
        id={listId}
        role="listbox"
        aria-label="Matching countries"
        hidden={!showList || results.length === 0}
        className="absolute inset-x-0 top-full z-30 mt-1 max-h-80 overflow-y-auto rounded-md border border-rule bg-paper-raised py-1 shadow-panel"
      >
        {results.map(({ country, via }, i) => (
          <li
            key={country.id}
            id={optionId(i)}
            role="option"
            aria-selected={i === activeIndex}
            // mousedown (not click) so the input's blur doesn't close the list first
            onMouseDown={(e) => {
              e.preventDefault();
              choose(country);
            }}
            onMouseMove={() => {
              setActive(i);
            }}
            className={cx(
              'flex cursor-pointer items-baseline justify-between gap-3 px-3 py-2 text-sm',
              i === activeIndex ? 'bg-paper-sunken' : '',
            )}
          >
            <span>
              <span className="font-semibold text-ink">{country.name}</span>
              {via && <span className="block text-xs text-ink-muted">Also: {via}</span>}
            </span>
            <span className="shrink-0 text-xs text-ink-muted">{country.subregion}</span>
          </li>
        ))}
      </ul>
      {showList && countries && results.length === 0 && (
        <p className="absolute inset-x-0 top-full z-30 mt-1 rounded-md border border-rule bg-paper-raised px-3 py-2.5 text-sm text-ink-muted shadow-panel">
          No country matches “{query.trim()}”. Try another spelling or an alternative name.
        </p>
      )}
      <p role="status" className="sr-only">
        {showList && countries
          ? results.length
            ? `${results.length} ${results.length === 1 ? 'country' : 'countries'} found`
            : 'No countries found'
          : ''}
      </p>
    </div>
  );
}
