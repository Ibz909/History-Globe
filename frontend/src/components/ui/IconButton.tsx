import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { cx } from './cx';

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  /** Accessible name (required: icon-only controls must be labelled). */
  label: string;
  children: ReactNode;
  tone?: 'plain' | 'floating';
}

/** 40px square on desktop, 44px on touch-sized screens. */
export function IconButton({
  label,
  children,
  tone = 'plain',
  className,
  type = 'button',
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex size-11 items-center justify-center rounded-md text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-40 lg:size-10',
        tone === 'floating'
          ? 'border border-rule bg-paper-raised shadow-float hover:bg-paper'
          : 'hover:bg-paper-sunken',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
