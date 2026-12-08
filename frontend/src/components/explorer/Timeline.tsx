import { Maximize2, Minus, Plus, Scan } from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { getCategory } from '../../features/events/categories';
import { PERIOD_PRESETS } from '../../features/events/periods';
import type { YearRange } from '../../features/timeline/playback';
import {
  fractionToYear,
  panView,
  ticks,
  viewAround,
  yearToFraction,
  zoomView,
  type Bounds,
  type TimeView,
} from '../../features/timeline/scale';
import type { HistoricalEvent } from '../../types/event';
import { eventDateText } from '../../utils/eventDates';
import { formatYear } from '../../utils/years';
import { IconButton } from '../ui/IconButton';
import { cx } from '../ui/cx';
import { RangeHandle } from './RangeHandle';

export interface OpenRange {
  from: number | null;
  to: number | null;
}

interface TimelineProps {
  events: readonly HistoricalEvent[];
  selectedEvent: string | null;
  onSelectEvent: (id: string) => void;
  /** The time filter from the URL (null = open end). */
  range: OpenRange;
  onRangeChange: (range: OpenRange) => void;
  /** Earliest and latest years the view may show. */
  bounds: Bounds;
  /** The visible span (owned by the page: playback without a chosen range plays what is visible). */
  view: TimeView;
  onViewChange: (update: (v: TimeView) => TimeView) => void;
  /** The playback step on screen, or null. */
  playhead: YearRange | null;
  /** During playback: is this event shown at the playhead? (others are dimmed) */
  isActive?: (e: HistoricalEvent) => boolean;
  /** Playback controls row. */
  controls?: ReactNode;
  compact?: boolean;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const pct = (f: number) => `${(f * 100).toFixed(3)}%`;
const endOf = (e: HistoricalEvent) => (e.end ? Math.max(e.end.year, e.start.year) : e.start.year);

/**
 * Zoomable timeline (SPEC §7): adaptive ticks on round historical years (never year 0),
 * multi-year events as bars, a draggable/keyboard range selector written to the URL, and the
 * playback playhead.
 */
export function Timeline({
  events,
  selectedEvent,
  onSelectEvent,
  range,
  onRangeChange,
  bounds,
  view,
  onViewChange,
  playhead,
  isActive,
  controls,
  compact = false,
}: TimelineProps) {
  const setView = (next: TimeView | ((v: TimeView) => TimeView)) => {
    onViewChange(typeof next === 'function' ? next : () => next);
  };
  const [draft, setDraft] = useState<YearRange | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ kind: 'select' | 'from' | 'to'; anchor: number; moved: boolean } | null>(
    null,
  );

  // Wheel: zoom around the cursor; horizontal/shift wheel pans. Non-passive so the page doesn't scroll.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      onViewChange((v) => {
        const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
        if (horizontal) {
          const delta = (e.shiftKey ? e.deltaY : e.deltaX) / rect.width;
          return panView(v, delta * (v.end - v.start), bounds);
        }
        const anchor = fractionToYear((e.clientX - rect.left) / rect.width, v);
        return zoomView(v, Math.exp(e.deltaY * 0.002), anchor, bounds);
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, [bounds, onViewChange]);

  const yearAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return view.start;
    return Math.round(fractionToYear(clamp((clientX - rect.left) / rect.width, 0, 1), view));
  };

  const shown: YearRange | null =
    draft ??
    (range.from !== null || range.to !== null
      ? { from: range.from ?? bounds.min, to: range.to ?? bounds.max }
      : null);

  const commit = (r: YearRange | null) => {
    setDraft(null);
    if (!r) return;
    const from = Math.min(r.from, r.to);
    const to = Math.max(r.from, r.to);
    onRangeChange({
      from: from <= bounds.min ? null : from,
      to: to >= bounds.max ? null : to,
    });
  };

  const onTrackPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button,[role=slider]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { kind: 'select', anchor: yearAt(e.clientX), moved: false };
  };
  const onHandlePointerDown = (kind: 'from' | 'to', e: PointerEvent<HTMLDivElement>) => {
    if (!shown) return;
    e.stopPropagation();
    trackRef.current?.setPointerCapture(e.pointerId);
    drag.current = { kind, anchor: kind === 'from' ? shown.to : shown.from, moved: true };
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const year = yearAt(e.clientX);
    if (
      d.kind === 'select' &&
      !d.moved &&
      Math.abs(year - d.anchor) < (view.end - view.start) / 200
    )
      return;
    d.moved = true;
    setDraft({ from: Math.min(d.anchor, year), to: Math.max(d.anchor, year) });
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) commit(draft);
  };

  const onTrackKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const span = view.end - view.start;
    const mid = (view.start + view.end) / 2;
    const actions: Record<string, () => TimeView> = {
      ArrowLeft: () => panView(view, -span * 0.1, bounds),
      ArrowRight: () => panView(view, span * 0.1, bounds),
      '+': () => zoomView(view, 0.7, mid, bounds),
      '=': () => zoomView(view, 0.7, mid, bounds),
      '-': () => zoomView(view, 1 / 0.7, mid, bounds),
      Home: () => ({ start: bounds.min, end: bounds.max }),
    };
    const action = actions[e.key];
    if (!action) return;
    e.preventDefault();
    setView(action());
  };

  const inView = (e: HistoricalEvent) => endOf(e) >= view.start && e.start.year <= view.end;
  const earlier = events.filter((e) => endOf(e) < view.start);
  const later = events.filter((e) => e.start.year > view.end);
  const visible = events.filter(inView);
  const bars = visible.filter((e) => endOf(e) > e.start.year);
  const dots = visible.filter((e) => endOf(e) === e.start.year);

  // Roving focus: one event is a Tab stop (the selected one if shown, else the earliest); on an
  // event, Left/Right move through the shown events in date order, Home/End to the ends.
  const order = [...visible].sort((a, b) => a.start.year - b.start.year || endOf(a) - endOf(b));
  const [focusId, setFocusId] = useState<string | null>(null);
  const tabStop =
    [focusId, selectedEvent].find((id) => id && order.some((e) => e.id === id)) ?? order[0]?.id;
  const eventButtons = useRef(new Map<string, HTMLButtonElement>());
  const eventRef = (id: string) => (el: HTMLButtonElement | null) => {
    if (el) eventButtons.current.set(id, el);
    else eventButtons.current.delete(id);
  };
  const onEventKeyDown = (e: KeyboardEvent<HTMLButtonElement>, id: string) => {
    const i = order.findIndex((x) => x.id === id);
    const target = {
      ArrowLeft: order[i - 1],
      ArrowRight: order[i + 1],
      Home: order[0],
      End: order.at(-1),
    }[e.key];
    if (!(e.key in { ArrowLeft: 1, ArrowRight: 1, Home: 1, End: 1 })) return;
    e.preventDefault();
    e.stopPropagation(); // the track's own arrow keys pan the view
    if (!target) return;
    setFocusId(target.id);
    eventButtons.current.get(target.id)?.focus();
  };
  // Drop ticks whose labels would be cut off at the edges.
  const axis = useMemo(
    () =>
      ticks(view, compact ? 4 : 8).filter((t) => {
        const f = yearToFraction(t.year, view);
        return f > 0.035 && f < 0.965;
      }),
    [view, compact],
  );
  const span = view.end - view.start;
  const handleStep = Math.max(1, Math.round(span / 200));

  const mark = (e: HistoricalEvent) => {
    const { colorVar, label } = getCategory(e.category);
    const selected = e.id === selectedEvent;
    const dim = isActive ? !isActive(e) : false;
    return {
      selected,
      dim,
      color: `var(${colorVar})`,
      name: `${e.title}, ${eventDateText(e)}, ${label}`,
    };
  };

  return (
    <section
      aria-label="Timeline"
      className={cx(
        'bg-paper-raised select-none',
        compact ? 'px-1 pt-1' : 'border-t border-rule px-5 pt-3 pb-3',
      )}
    >
      {!compact && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          {controls}
          <div className="flex items-center gap-1">
            <span className="mr-2 text-xs text-ink-muted">
              {formatYear(Math.round(view.start))} – {formatYear(Math.round(view.end))}
            </span>
            <IconButton
              label="Zoom timeline out"
              onClick={() => {
                setView((v) => zoomView(v, 1 / 0.6, (v.start + v.end) / 2, bounds));
              }}
            >
              <Minus aria-hidden className="size-4" />
            </IconButton>
            <IconButton
              label="Zoom timeline in"
              onClick={() => {
                setView((v) => zoomView(v, 0.6, (v.start + v.end) / 2, bounds));
              }}
            >
              <Plus aria-hidden className="size-4" />
            </IconButton>
            {shown && (
              <IconButton
                label="Fit the selected range"
                onClick={() => {
                  setView(viewAround(shown.from, shown.to, bounds));
                }}
              >
                <Scan aria-hidden className="size-4" />
              </IconButton>
            )}
            <IconButton
              label="Show all of time"
              onClick={() => {
                setView({ start: bounds.min, end: bounds.max });
              }}
            >
              <Maximize2 aria-hidden className="size-4" />
            </IconButton>
          </div>
        </div>
      )}
      {compact && controls}

      <div className="relative">
        {!compact && (
          <div className="relative h-5 overflow-hidden" aria-hidden>
            {PERIOD_PRESETS.map((p) => {
              const from = Math.max(p.start ?? -Infinity, view.start);
              const to = Math.min(p.end ?? Infinity, view.end);
              if (to <= from) return null;
              return (
                <div
                  key={p.id}
                  className="absolute top-0 flex h-5 items-center overflow-hidden border-l border-rule pl-1.5 text-[11px] tracking-[var(--tracking-caps)] whitespace-nowrap text-ink-muted uppercase"
                  style={{
                    left: pct(yearToFraction(from, view)),
                    width: pct(yearToFraction(to, view) - yearToFraction(from, view)),
                  }}
                >
                  {p.label}
                </div>
              );
            })}
          </div>
        )}

        {/* Track: drag to choose a range; wheel zooms; keys pan (←/→) and zoom (+/−). */}
        <div
          ref={trackRef}
          role="group"
          tabIndex={0}
          aria-label={`Events from ${formatYear(Math.round(view.start))} to ${formatYear(
            Math.round(view.end),
          )}. Left and right arrows move, plus and minus zoom, Home shows all of time. Drag to choose a range. Tab to the events, then left and right arrows go from one event to the next.`}
          onKeyDown={onTrackKeyDown}
          onPointerDown={onTrackPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            drag.current = null;
            setDraft(null);
          }}
          className={cx(
            // A size container: bar widths below use cqw (percent of this track's width).
            '@container relative cursor-crosshair touch-none overflow-hidden bg-paper-sunken',
            compact ? 'h-10' : 'h-14',
          )}
        >
          {shown && (
            <div
              aria-hidden
              className="absolute inset-y-0 bg-bronze-soft/35"
              style={{
                left: pct(clamp(yearToFraction(shown.from, view), 0, 1)),
                right: pct(1 - clamp(yearToFraction(shown.to + 1, view), 0, 1)),
              }}
            />
          )}
          {playhead && (
            <div
              aria-hidden
              className="absolute inset-y-0 border-x-2 border-ink bg-ink/10"
              style={{
                left: pct(clamp(yearToFraction(playhead.from, view), 0, 1)),
                width: `max(3px, ${pct(
                  clamp(yearToFraction(playhead.to + 1, view), 0, 1) -
                    clamp(yearToFraction(playhead.from, view), 0, 1),
                )})`,
              }}
            />
          )}

          <ol aria-label="Events on the timeline" className="absolute inset-0">
            {/* Multi-year events: bars from start to end (top lane). The button is at least
                24 px each way (WCAG 2.5.8) and centred on the bar, which keeps its true length. */}
            {bars.map((e) => {
              const m = mark(e);
              const left = clamp(yearToFraction(e.start.year, view), 0, 1) * 100;
              const span = clamp(yearToFraction(endOf(e) + 1, view), 0, 1) * 100 - left;
              const target = `max(24px, ${span}cqw)`;
              return (
                <li
                  key={e.id}
                  className="absolute top-0"
                  style={{
                    left: `calc(${left}cqw + ${span / 2}cqw - ${target} / 2)`,
                    width: target,
                  }}
                >
                  <button
                    type="button"
                    aria-label={m.name}
                    aria-current={m.selected ? 'true' : undefined}
                    title={m.name}
                    ref={eventRef(e.id)}
                    tabIndex={e.id === tabStop ? 0 : -1}
                    onKeyDown={(k) => {
                      onEventKeyDown(k, e.id);
                    }}
                    onFocus={() => {
                      setFocusId(e.id);
                    }}
                    onClick={() => {
                      onSelectEvent(e.id);
                    }}
                    className={cx(
                      'flex h-6 w-full items-center justify-center',
                      m.dim && 'opacity-25',
                    )}
                  >
                    <span
                      className={cx(
                        'block h-2.5 rounded-full',
                        m.selected && 'ring-2 ring-ink ring-offset-1',
                      )}
                      style={{ backgroundColor: m.color, width: `max(8px, ${span}cqw)` }}
                    />
                  </button>
                </li>
              );
            })}
            {/* Single-date events: dots (bottom lane) */}
            {dots.map((e) => {
              const m = mark(e);
              return (
                <li
                  key={e.id}
                  className={cx('absolute -translate-x-1/2', compact ? 'top-4' : 'top-6')}
                  style={{ left: pct(yearToFraction(e.start.year + 0.5, view)) }}
                >
                  <button
                    type="button"
                    aria-label={m.name}
                    aria-current={m.selected ? 'true' : undefined}
                    title={m.name}
                    ref={eventRef(e.id)}
                    tabIndex={e.id === tabStop ? 0 : -1}
                    onKeyDown={(k) => {
                      onEventKeyDown(k, e.id);
                    }}
                    onFocus={() => {
                      setFocusId(e.id);
                    }}
                    onClick={() => {
                      onSelectEvent(e.id);
                    }}
                    className={cx(
                      'group flex size-6 items-center justify-center rounded-full',
                      m.dim && 'opacity-25',
                    )}
                  >
                    <span
                      className={cx(
                        'block rounded-full border-2 border-paper-raised transition-transform group-hover:scale-125',
                        m.selected ? 'size-4 ring-2 ring-ink' : 'size-3',
                      )}
                      style={{ backgroundColor: m.color }}
                    />
                  </button>
                </li>
              );
            })}
          </ol>

          {shown && !compact && (
            <>
              <RangeHandle
                label="Start of time range"
                value={shown.from}
                min={bounds.min}
                max={shown.to}
                fraction={clamp(yearToFraction(shown.from, view), 0, 1)}
                step={handleStep}
                onChange={(v) => {
                  setDraft({ from: v, to: shown.to });
                }}
                onCommit={() => {
                  if (draft) commit(draft);
                }}
                onPointerDown={(e) => {
                  onHandlePointerDown('from', e);
                }}
              />
              <RangeHandle
                label="End of time range"
                value={shown.to}
                min={shown.from}
                max={bounds.max}
                fraction={clamp(yearToFraction(shown.to + 1, view), 0, 1)}
                step={handleStep}
                onChange={(v) => {
                  setDraft({ from: shown.from, to: v });
                }}
                onCommit={() => {
                  if (draft) commit(draft);
                }}
                onPointerDown={(e) => {
                  onHandlePointerDown('to', e);
                }}
              />
            </>
          )}

          {earlier.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const first = Math.min(...earlier.map((e) => e.start.year));
                setView(viewAround(first, view.end, bounds));
              }}
              className="absolute top-1/2 left-1 z-30 -translate-y-1/2 rounded-sm bg-paper-raised px-1.5 py-0.5 text-xs whitespace-nowrap text-ink-muted shadow-float hover:text-ink"
              title={earlier.map((e) => e.title).join(', ')}
            >
              +{earlier.length} earlier
            </button>
          )}
          {later.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const last = Math.max(...later.map(endOf));
                setView(viewAround(view.start, last, bounds));
              }}
              className="absolute top-1/2 right-1 z-30 -translate-y-1/2 rounded-sm bg-paper-raised px-1.5 py-0.5 text-xs whitespace-nowrap text-ink-muted shadow-float hover:text-ink"
              title={later.map((e) => e.title).join(', ')}
            >
              +{later.length} later
            </button>
          )}
        </div>

        {/* Axis: round historical years, never year 0 */}
        <div className="relative h-6 overflow-hidden" aria-hidden>
          {axis.map((t) => (
            <div
              key={t.year}
              className="absolute top-0 -translate-x-1/2 text-center text-xs whitespace-nowrap text-ink-muted tabular-nums"
              style={{ left: pct(yearToFraction(t.year, view)) }}
            >
              <div className="mx-auto h-1.5 w-px bg-ink-faint" />
              {t.label}
            </div>
          ))}
        </div>
      </div>
      {!compact && (
        <p className="sr-only" aria-live="polite">
          {shown ? `Time range ${formatYear(shown.from)} to ${formatYear(shown.to)}` : ''}
        </p>
      )}
    </section>
  );
}
