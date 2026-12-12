import { Pause, Play, RotateCcw, SkipBack, SkipForward } from 'lucide-react';
import { useId } from 'react';
import {
  SPEEDS,
  formatWindow,
  type PlaybackMode,
  type Speed,
  type YearRange,
} from '../../features/timeline/playback';
import { IconButton } from '../ui/IconButton';
import { SegmentedControl } from '../ui/SegmentedControl';
import { cx } from '../ui/cx';

const MODES = [
  { value: 'during', label: 'During period' },
  { value: 'cumulative', label: 'Cumulative' },
] as const satisfies readonly { value: PlaybackMode; label: string }[];

interface PlaybackControlsProps {
  /** The step being shown, or null when playback is off. */
  window: YearRange | null;
  range: YearRange | null;
  playing: boolean;
  mode: PlaybackMode;
  speed: Speed;
  activeCount: number | null;
  onPlayPause: () => void;
  onRestart: () => void;
  onStepBack: () => void;
  onStepForward: () => void;
  onStop: () => void;
  onMode: (mode: PlaybackMode) => void;
  onSpeed: (speed: Speed) => void;
  /** full: everything (desktop); compact: buttons + readout (mobile timeline); settings: mode + speed. */
  variant?: 'full' | 'compact' | 'settings';
}

/** Play/pause, restart, step, speed and mode (SPEC §7). */
export function PlaybackControls({
  window: win,
  range,
  playing,
  mode,
  speed,
  activeCount,
  onPlayPause,
  onRestart,
  onStepBack,
  onStepForward,
  onStop,
  onMode,
  onSpeed,
  variant = 'full',
}: PlaybackControlsProps) {
  const compact = variant === 'compact';
  const settingsOnly = variant === 'settings';
  const speedId = useId();
  const disabled = range === null;
  // Before playback starts, the button says what it does; after that the years take its place.
  const idle = range !== null && win === null;
  const readout = win ? formatWindow(win) : 'No events';
  return (
    <div className={cx('flex flex-wrap items-center gap-x-3 gap-y-2', compact && 'gap-x-2')}>
      {!settingsOnly && (
        <>
          <div className="flex items-center gap-0.5">
            {!compact && (
              <IconButton label="Restart playback" onClick={onRestart} disabled={disabled}>
                <RotateCcw aria-hidden className="size-4" />
              </IconButton>
            )}
            <IconButton label="Step back" onClick={onStepBack} disabled={disabled}>
              <SkipBack aria-hidden className="size-4" />
            </IconButton>
            <IconButton
              label={playing ? 'Pause' : 'Play through time'}
              onClick={onPlayPause}
              disabled={disabled}
              tone="floating"
              className={idle ? 'w-auto gap-2 px-3 lg:w-auto' : undefined}
            >
              {playing ? (
                <Pause aria-hidden className="size-4" />
              ) : (
                <Play aria-hidden className="size-4" />
              )}
              {idle && (
                <span className="text-sm font-semibold whitespace-nowrap">Play through time</span>
              )}
            </IconButton>
            <IconButton label="Step forward" onClick={onStepForward} disabled={disabled}>
              <SkipForward aria-hidden className="size-4" />
            </IconButton>
          </div>

          {!idle && (
            <p className="min-w-40 font-serif text-lg font-semibold text-ink tabular-nums">
              {readout}
              {win && activeCount !== null && (
                <span className="ml-2 font-sans text-xs font-normal text-ink-muted">
                  {activeCount} {activeCount === 1 ? 'event' : 'events'}
                </span>
              )}
            </p>
          )}
          {/* Announce only when paused or stepping, never on every automatic step. */}
          <p className="sr-only" aria-live="polite">
            {!playing && win ? `Showing ${readout}, ${activeCount ?? 0} events` : ''}
          </p>
        </>
      )}

      {!compact && (
        <>
          <SegmentedControl
            label="Playback mode"
            options={MODES}
            value={mode}
            onChange={onMode}
            className="shadow-none"
          />
          <label htmlFor={speedId} className="flex items-center gap-1.5 text-sm text-ink-muted">
            Speed
            <select
              id={speedId}
              value={speed}
              onChange={(e) => {
                onSpeed(Number(e.target.value) as Speed);
              }}
              className="h-9 rounded-md border border-rule bg-paper-raised px-2 text-sm text-ink"
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
          {win && !settingsOnly && (
            <button
              type="button"
              onClick={onStop}
              className="h-9 text-sm font-semibold text-focus underline underline-offset-2"
            >
              Show whole range
            </button>
          )}
        </>
      )}
    </div>
  );
}
