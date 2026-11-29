import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { formatYear } from '../../utils/years';

interface RangeHandleProps {
  label: string; // "Start of range" / "End of range"
  value: number;
  min: number;
  max: number;
  /** Position along the track, 0–1. */
  fraction: number;
  /** Keyboard step in years. */
  step: number;
  onChange: (value: number) => void;
  onCommit: () => void;
  onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
}

/** One thumb of the range selector: a real slider (WAI-ARIA), spoken as "500 BCE", not −499. */
export function RangeHandle({
  label,
  value,
  min,
  max,
  fraction,
  step,
  onChange,
  onCommit,
  onPointerDown,
}: RangeHandleProps) {
  // Keyboard changes commit after a short pause (or on blur), so holding an arrow key adds one
  // history entry, not one per press.
  const timer = useRef<number | undefined>(undefined);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
    },
    [],
  );
  const scheduleCommit = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(onCommit, 600);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const delta: Record<string, number> = {
      ArrowLeft: -step,
      ArrowDown: -step,
      ArrowRight: step,
      ArrowUp: step,
      PageDown: -step * 10,
      PageUp: step * 10,
    };
    let next: number | null = null;
    if (e.key in delta) next = value + (delta[e.key] ?? 0);
    else if (e.key === 'Home') next = min;
    else if (e.key === 'End') next = max;
    if (next === null) return;
    e.preventDefault();
    e.stopPropagation();
    onChange(Math.round(Math.min(max, Math.max(min, next))));
  };

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={formatYear(value)}
      onKeyDown={onKeyDown}
      onKeyUp={scheduleCommit}
      onBlur={() => {
        window.clearTimeout(timer.current);
        onCommit();
      }}
      onPointerDown={onPointerDown}
      className="absolute top-0 bottom-0 z-20 flex w-6 -translate-x-1/2 cursor-ew-resize touch-none justify-center"
      style={{ left: `${fraction * 100}%` }}
    >
      <span className="block h-full w-1 rounded-sm bg-ink" />
    </div>
  );
}
