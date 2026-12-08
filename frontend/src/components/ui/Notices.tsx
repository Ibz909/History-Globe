import { FlaskConical, Info } from 'lucide-react';
import type { ReactNode } from 'react';

/** Visible marker for prose that has not been written/reviewed yet (never fake content). */
export function PlaceholderText({ what }: { what: string }) {
  return (
    <div className="rounded-sm border border-dashed border-ink-faint px-3 py-2.5 text-sm text-ink-muted">
      <span className="font-semibold text-ink">Placeholder.</span> The {what} will be written from
      cited sources and published only after review.
    </div>
  );
}

export function EmptyState({ children }: { children?: ReactNode }) {
  return (
    <p className="flex gap-2 text-sm text-ink-muted">
      <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>
        {children ?? 'Detailed historical information for this region is currently being expanded.'}
      </span>
    </p>
  );
}

/** Shown wherever fixture data is on screen (Phase 2 design only). */
export function SampleDataNotice({
  className,
  short = false,
}: {
  className?: string;
  short?: boolean;
}) {
  return (
    <p
      className={`inline-flex items-center gap-1.5 rounded-sm bg-ink px-2 py-1 text-xs font-semibold whitespace-nowrap text-paper ${className ?? ''}`}
    >
      <FlaskConical aria-hidden className="size-3.5" />
      {short ? 'Sample data' : 'Sample data — design preview'}
    </p>
  );
}
