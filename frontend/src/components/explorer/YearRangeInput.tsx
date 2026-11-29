import { useId, useState, type SyntheticEvent } from 'react';
import { parseYearInput, toHistorical, type Era } from '../../utils/years';
import { Button } from '../ui/Button';

interface YearRangeInputProps {
  from: number | null;
  to: number | null;
  onApply: (range: { from: number | null; to: number | null }) => void;
}

interface Field {
  text: string;
  era: Era;
}

const toField = (astro: number | null): Field => {
  if (astro === null) return { text: '', era: 'CE' };
  const { year, era } = toHistorical(astro);
  return { text: String(year), era };
};

/** Custom year range: a whole year plus BCE/CE (never a signed number), applied on submit. */
export function YearRangeInput({ from, to, onApply }: YearRangeInputProps) {
  const id = useId();
  const [start, setStart] = useState<Field>(() => toField(from));
  const [end, setEnd] = useState<Field>(() => toField(to));
  const [error, setError] = useState<string | null>(null);

  // Follow outside changes (preset buttons, chips, reset) without an effect:
  // re-derive the fields when the applied values change.
  const [applied, setApplied] = useState({ from, to });
  if (applied.from !== from || applied.to !== to) {
    setApplied({ from, to });
    setStart(toField(from));
    setEnd(toField(to));
    setError(null);
  }

  const submit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      const a = parseYearInput(start.text, start.era);
      const b = parseYearInput(end.text, end.era);
      if (a !== null && b !== null && a > b) throw new RangeError('“From” must not be after “to”.');
      setError(null);
      onApply({ from: a, to: b });
    } catch (e) {
      setError(e instanceof RangeError ? e.message : 'Check the years.');
    }
  };

  const row = (label: string, field: Field, set: (f: Field) => void, key: string) => (
    <div className="flex items-end gap-1.5">
      <label className="flex-1 text-xs text-ink-muted">
        {label}
        <input
          inputMode="numeric"
          value={field.text}
          onChange={(e) => {
            set({ ...field, text: e.target.value });
          }}
          placeholder="Year"
          aria-invalid={error !== null}
          aria-describedby={error ? `${id}-err` : undefined}
          className="mt-1 h-10 w-full rounded-md border border-rule bg-paper-raised px-2.5 text-sm text-ink focus-visible:border-focus"
          name={`${key}-year`}
        />
      </label>
      <label className="sr-only" htmlFor={`${id}-${key}-era`}>
        {label} era
      </label>
      <select
        id={`${id}-${key}-era`}
        value={field.era}
        onChange={(e) => {
          set({ ...field, era: e.target.value as Era });
        }}
        className="h-10 rounded-md border border-rule bg-paper-raised px-2 text-sm text-ink"
      >
        <option value="BCE">BCE</option>
        <option value="CE">CE</option>
      </select>
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-2" aria-label="Custom year range">
      <div className="grid grid-cols-2 gap-2">
        {row('From', start, setStart, 'from')}
        {row('To', end, setEnd, 'to')}
      </div>
      {error && (
        <p id={`${id}-err`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full">
        Apply years
      </Button>
    </form>
  );
}
