import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router';
import { cx } from '../ui/cx';
import { DataNotice } from '../ui/Notices';

const navLink = ({ isActive }: { isActive: boolean }) =>
  cx(
    'inline-flex h-14 items-center border-b-2 px-1 text-sm font-semibold transition-colors',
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
  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-8 border-b border-rule bg-paper px-5">
      <Wordmark />
      <nav aria-label="Main" className="flex gap-6">
        <NavLink to="/explore" className={navLink}>
          Explore
        </NavLink>
        <NavLink to="/collections" className={navLink}>
          Collections
        </NavLink>
        <NavLink to="/about" className={(state) => cx(navLink(state), 'hidden md:inline-flex')}>
          About
        </NavLink>
      </nav>
      <div className="ml-auto flex items-center gap-4">
        {search}
        <DataNotice />
      </div>
    </header>
  );
}
