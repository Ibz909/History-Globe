import type { ReactNode } from 'react';

/** Small-caps label above a heading. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-xs font-semibold tracking-[var(--tracking-caps)] text-bronze uppercase">
      {children}
    </p>
  );
}
