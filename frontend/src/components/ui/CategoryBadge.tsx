import type { CategoryId } from '../../types/event';
import { getCategory } from '../../features/events/categories';
import { cx } from './cx';

interface CategoryBadgeProps {
  category: CategoryId;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  /** Icon only and hidden from assistive tech, when nearby text already names the category. */
  decorative?: boolean;
}

/** Category = icon + colour + label (never colour alone). */
export function CategoryBadge({
  category,
  size = 'md',
  showLabel = true,
  decorative = false,
}: CategoryBadgeProps) {
  const { Icon, label, colorVar } = getCategory(category);
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span
        className={cx(
          'inline-flex shrink-0 items-center justify-center rounded-full text-white',
          size === 'sm' ? 'size-5' : 'size-7',
        )}
        style={{ backgroundColor: `var(${colorVar})` }}
        aria-hidden={showLabel || decorative}
        role={showLabel || decorative ? undefined : 'img'}
        aria-label={showLabel || decorative ? undefined : label}
      >
        <Icon className={size === 'sm' ? 'size-3' : 'size-4'} strokeWidth={2.25} aria-hidden />
      </span>
      {showLabel && (
        <span className="font-semibold" style={{ color: `var(${colorVar})` }}>
          {label}
        </span>
      )}
    </span>
  );
}
