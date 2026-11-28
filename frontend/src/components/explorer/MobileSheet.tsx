import { ChevronUp } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cx } from '../ui/cx';

interface MobileSheetProps {
  peek: ReactNode;
  children: ReactNode;
  /** Opening a selection expands the sheet; the parent controls that via `expanded`. */
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  footer?: ReactNode;
}

/** Bottom sheet with two snap states (peek / expanded). Mobile only. */
export function MobileSheet({
  peek,
  children,
  expanded,
  onExpandedChange,
  footer,
}: MobileSheetProps) {
  const contentId = useId();
  return (
    <section
      aria-label="Details"
      className={cx(
        'absolute inset-x-0 bottom-0 z-20 flex flex-col border-t border-rule bg-paper-raised shadow-panel transition-[max-height] duration-[var(--motion-base)]',
        expanded ? 'max-h-[78dvh]' : 'max-h-44',
      )}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={contentId}
        onClick={() => {
          onExpandedChange(!expanded);
        }}
        className="flex min-h-12 w-full items-center gap-3 px-4 pt-2 text-left"
      >
        <span className="absolute top-1.5 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-rule" />
        <span className="min-w-0 flex-1">{peek}</span>
        <ChevronUp
          aria-hidden
          className={cx(
            'size-5 shrink-0 text-ink-muted transition-transform',
            expanded && 'rotate-180',
          )}
        />
        <span className="sr-only">{expanded ? 'Collapse details' : 'Expand details'}</span>
      </button>
      {footer}
      <div
        id={contentId}
        hidden={!expanded}
        className="min-h-0 flex-1 overflow-y-auto px-4 pt-2 pb-6"
      >
        {children}
      </div>
    </section>
  );
}
