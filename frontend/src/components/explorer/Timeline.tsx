import { Play, SkipBack, SkipForward } from 'lucide-react';
import { PERIOD_PRESETS } from '../../features/events/periods';
import { getCategory } from '../../features/events/categories';
import type { HistoricalEvent } from '../../types/event';
import { eventDateText } from '../../utils/eventDates';
import { formatYear } from '../../utils/years';
import { IconButton } from '../ui/IconButton';
import { SegmentedControl } from '../ui/SegmentedControl';
import { cx } from '../ui/cx';

// Fixed domain until Phase 7 makes the timeline adaptive and zoomable. Earlier events are
// counted in a "+N earlier" marker at the left edge rather than drawn off-chart.
const DOMAIN: [number, number] = [-799, 2050];
const TICKS = [-499, 1, 500, 1000, 1500, 2000]; // astronomical: 500 BCE, 1 CE, ...

const pct = (year: number) => ((year - DOMAIN[0]) / (DOMAIN[1] - DOMAIN[0])) * 100;

interface TimelineProps {
  events: readonly HistoricalEvent[];
  selectedEvent: string | null;
  onSelectEvent: (id: string) => void;
  compact?: boolean;
}

export function Timeline({ events, selectedEvent, onSelectEvent, compact = false }: TimelineProps) {
  const first = events[0];
  const last = events[events.length - 1];
  const earlier = events.filter((e) => e.start.year < DOMAIN[0]);
  const inRange = events.filter((e) => e.start.year >= DOMAIN[0]);
  return (
    <section
      aria-label="Timeline"
      className={cx(
        'bg-paper-raised',
        compact ? 'px-1 pt-1' : 'border-t border-rule px-5 pt-3 pb-4',
      )}
    >
      {!compact && (
        <div className="mb-2 flex items-center gap-4">
          <div className="flex items-center gap-1">
            <IconButton label="Step back (not active yet)" disabled>
              <SkipBack aria-hidden className="size-4" />
            </IconButton>
            <IconButton label="Play (not active yet)" disabled>
              <Play aria-hidden className="size-4" />
            </IconButton>
            <IconButton label="Step forward (not active yet)" disabled>
              <SkipForward aria-hidden className="size-4" />
            </IconButton>
          </div>
          <fieldset disabled className="opacity-60">
            <legend className="sr-only">Playback mode (not active yet)</legend>
            <SegmentedControl
              label="Playback mode"
              value="during"
              onChange={() => undefined}
              options={[
                { value: 'during', label: 'During period' },
                { value: 'cumulative', label: 'Cumulative' },
              ]}
              className="shadow-none"
            />
          </fieldset>
          <p className="text-sm text-ink-muted">
            Showing{' '}
            <span className="font-semibold text-ink">
              {first && last
                ? `${formatYear(first.start.year)} – ${formatYear(last.start.year)}`
                : 'all dates'}
            </span>
            <span className="ml-2 text-xs">Playback and range selection come later.</span>
          </p>
        </div>
      )}

      <div className={cx('relative', compact ? 'px-5' : 'px-6')}>
        {/* Period bands: approximate, region-dependent */}
        {!compact && (
          <div className="relative h-5" aria-hidden>
            {PERIOD_PRESETS.map((p) => ({
              ...p,
              from: Math.max(p.start ?? -Infinity, DOMAIN[0]),
              to: Math.min(p.end ?? Infinity, DOMAIN[1]),
            }))
              .filter((p) => p.to > p.from)
              .map((p) => (
                <div
                  key={p.id}
                  className="absolute top-0 flex h-5 items-center overflow-hidden border-l border-rule pl-1.5 text-[11px] tracking-[var(--tracking-caps)] whitespace-nowrap text-ink-muted uppercase"
                  style={{
                    left: `${pct(p.from)}%`,
                    width: `${pct(p.to) - pct(p.from)}%`,
                  }}
                >
                  {p.label}
                </div>
              ))}
          </div>
        )}

        {/* Event density strip: each event is a focusable button (non-map way to reach events) */}
        <ol className={cx('relative bg-paper-sunken', compact ? 'h-8' : 'h-10')}>
          {earlier.length > 0 && (
            <li className="absolute top-1/2 left-1 z-10 -translate-y-1/2">
              <span
                className="rounded-sm bg-paper-raised px-1 text-xs whitespace-nowrap text-ink-muted"
                title={earlier.map((e) => e.title).join(', ')}
              >
                +{earlier.length} earlier
              </span>
            </li>
          )}
          {inRange.map((e) => {
            const { colorVar, label } = getCategory(e.category);
            const selected = e.id === selectedEvent;
            return (
              <li
                key={e.id}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${pct(e.start.year)}%` }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectEvent(e.id);
                  }}
                  aria-label={`${e.title}, ${eventDateText(e)}, ${label}`}
                  aria-current={selected ? 'true' : undefined}
                  title={`${e.title} — ${eventDateText(e)}`}
                  className="group flex size-7 items-center justify-center rounded-full"
                >
                  <span
                    className={cx(
                      'block rounded-full border-2 border-paper-raised transition-transform group-hover:scale-125',
                      selected ? 'size-4 ring-2 ring-ink' : 'size-3',
                    )}
                    style={{ backgroundColor: `var(${colorVar})` }}
                  />
                </button>
              </li>
            );
          })}
        </ol>

        {/* Axis */}
        <div className="relative h-6" aria-hidden>
          {TICKS.map((t) => (
            <div
              key={t}
              className="absolute top-0 -translate-x-1/2 text-center text-xs whitespace-nowrap text-ink-muted tabular-nums"
              style={{ left: `${pct(t)}%` }}
            >
              <div className="mx-auto h-1.5 w-px bg-ink-faint" />
              {formatYear(t)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
