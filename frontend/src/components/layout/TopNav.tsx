import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { cx } from '../ui/cx';
import { DataNotice } from '../ui/Notices';

const navLink = ({ isActive }: { isActive: boolean }) =>
  cx(
    'inline-flex h-11 shrink-0 items-center border-b-2 px-1 text-sm md:h-14 font-semibold transition-colors',
    isActive ? 'border-bronze text-ink' : 'border-transparent text-ink-muted hover:text-ink',
  );

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-baseline gap-2 rounded-sm">
      <span
        className={cx(
          'font-serif font-semibold tracking-tight whitespace-nowrap text-ink',
          compact ? 'text-lg' : 'text-xl',
        )}
      >
        History Globe
      </span>
      {!compact && (
        <span className="hidden text-xs tracking-[var(--tracking-caps)] text-ink-muted uppercase xl:inline">
          An atlas of world history
        </span>
      )}
    </Link>
  );
}

export function TopNav({ search }: { search?: ReactNode }) {
  // Below md the links get their own row, so the header never runs off a phone's screen.
  return (
    <header className="relative z-20 flex shrink-0 flex-wrap items-center gap-x-8 border-b border-rule bg-paper px-5 md:h-14 md:flex-nowrap">
      <div className="flex h-12 items-center md:h-auto">
        <Wordmark />
      </div>
      <div className="ml-auto flex items-center gap-4 md:order-last">
        {search}
        <span className="md:hidden">
          <DataNotice short />
        </span>
        <span className="hidden md:inline">
          <DataNotice />
        </span>
      </div>
      <nav
        aria-label="Main"
        className="order-last -mx-5 flex w-[calc(100%+2.5rem)] gap-6 overflow-x-auto px-5 md:order-none md:mx-0 md:w-auto md:overflow-visible md:px-0"
      >
        <NavLink to="/explore" className={navLink}>
          Explore
        </NavLink>
        <NavLink to="/events" className={navLink}>
          Events
        </NavLink>
        <NavLink to="/collections" className={navLink}>
          Collections
        </NavLink>
        <NavLink to="/about" className={navLink}>
          About
        </NavLink>
      </nav>
    </header>
  );
}
