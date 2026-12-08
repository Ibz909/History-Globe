import { ChevronLeft, ChevronRight, MapPinOff, X } from 'lucide-react';
import { Link } from 'react-router';
import type { ApiEventSummary } from '../../types/api';
import { formatEventDate } from '../../utils/eventDates';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';

interface JourneyBarProps {
  slug: string;
  title: string;
  step: number; // 1-based
  events: readonly ApiEventSummary[];
  period: string | null;
  onStep: (step: number) => void;
  onExit: () => void;
}

/** Guided journey controls (SPEC §13): progress, back/next and an exit to free exploration. */
export function JourneyBar({ slug, title, step, events, period, onStep, onExit }: JourneyBarProps) {
  const total = events.length;
  const event = events[step - 1];
  if (!event) return null;
  return (
    <section
      aria-label={`Journey: ${title}`}
      className="w-full max-w-md rounded-md border border-rule bg-paper-raised p-4 shadow-panel"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[var(--tracking-caps)] text-bronze uppercase">
            Journey ·{' '}
            <Link to={`/collections/${slug}`} className="underline-offset-2 hover:underline">
              {title}
            </Link>
          </p>
          <p aria-live="polite" className="mt-1">
            <span className="sr-only">
              Step {step} of {total}:{' '}
            </span>
            <span className="block truncate font-serif text-lg font-semibold first-letter:uppercase">
              {event.title}
            </span>
            <span className="block text-sm text-ink-muted">
              {formatEventDate(event.start, event.end)}
              {period && <> · showing the {period.toLowerCase()} period</>}
            </span>
          </p>
          {!event.location && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
              <MapPinOff aria-hidden className="size-3.5" />
              No mapped point for this event.
            </p>
          )}
        </div>
        <IconButton label="Exit the journey" onClick={onExit}>
          <X aria-hidden className="size-4" />
        </IconButton>
      </div>

      <div
        role="progressbar"
        aria-label="Journey progress"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        aria-valuetext={`Step ${step} of ${total}`}
        className="mt-3 h-1 w-full bg-paper-sunken"
      >
        <div className="h-full bg-bronze" style={{ width: `${(step / total) * 100}%` }} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <Button
          icon={<ChevronLeft aria-hidden className="size-4" />}
          disabled={step <= 1}
          onClick={() => {
            onStep(step - 1);
          }}
        >
          Back
        </Button>
        <span className="text-sm text-ink-muted tabular-nums">
          {step} / {total}
        </span>
        {step < total ? (
          <Button
            variant="primary"
            onClick={() => {
              onStep(step + 1);
            }}
          >
            Next
            <ChevronRight aria-hidden className="size-4" />
          </Button>
        ) : (
          <Button variant="primary" onClick={onExit}>
            Finish
          </Button>
        )}
      </div>
    </section>
  );
}
