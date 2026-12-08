import type { ReactNode } from 'react';
import { SiteFooter } from './SiteFooter';
import { TopNav } from './TopNav';

/** Top navigation, a readable content column and the footer, for every page but the explorer. */
export function PageShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <a
        href="#main"
        className="sr-only z-50 bg-ink px-3 py-2 text-paper focus:not-sr-only focus:absolute focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <TopNav />
      <main
        id="main"
        className={`mx-auto w-full flex-1 px-5 py-10 lg:py-14 ${wide ? 'max-w-7xl' : 'max-w-3xl'}`}
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

/** Body text for prose pages: comfortable measure and spacing. */
export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-4 text-base leading-relaxed text-ink [&_a]:text-focus [&_a]:underline [&_a]:underline-offset-2 [&_h2]:pt-4 [&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
      {children}
    </div>
  );
}
