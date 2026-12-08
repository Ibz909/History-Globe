import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { cx } from './cx';

interface ToggleChipProps {
  pressed: boolean;
  onToggle?: () => void;
  children: ReactNode;
  disabled?: boolean;
}

/** On/off filter option (aria-pressed). */
export function ToggleChip({ pressed, onToggle, children, disabled }: ToggleChipProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      disabled={disabled}
      className={cx(
        'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors disabled:cursor-not-allowed',
        pressed
          ? 'border-ink bg-ink text-paper'
          : 'border-rule bg-paper-raised text-ink hover:border-ink-faint',
      )}
    >
      {children}
    </button>
  );
}

interface FilterChipProps {
  label: string;
  onRemove?: () => void;
  disabled?: boolean;
}

/** Active filter with a remove button. */
export function FilterChip({ label, onRemove, disabled }: FilterChipProps) {
  return (
    <span className="inline-flex h-8 items-center gap-1 rounded-md border border-bronze/40 bg-paper-raised pr-1 pl-2.5 text-sm text-ink">
      {label}
      <button
        type="button"
        aria-label={`Remove filter: ${label}`}
        onClick={onRemove}
        disabled={disabled}
        className="inline-flex size-6 items-center justify-center rounded-sm text-ink-muted hover:bg-paper-sunken hover:text-ink disabled:cursor-not-allowed"
      >
        <X aria-hidden className="size-3.5" />
      </button>
    </span>
  );
}
