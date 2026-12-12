import { Link } from 'react-router';
import { SUPPORTING_PAGES } from '../../app/site';

export function SiteFooter() {
  return (
    <footer className="border-t border-rule bg-paper px-5 py-8 text-sm text-ink-muted">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:justify-between">
        <p className="max-w-xl">
          Map data: Natural Earth (public domain). Event facts: Wikidata (CC0). Images: Wikimedia
          Commons, credited where shown. Fonts: HG Serif and HG Sans, based on Source Serif 4 and
          Source Sans 3, and Space Grotesk for the name (all SIL OFL 1.1). Borders shown are modern
          borders.
        </p>
        <nav aria-label="About this site">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {SUPPORTING_PAGES.map((p) => (
              <li key={p.to}>
                <Link to={p.to} className="underline-offset-2 hover:text-ink hover:underline">
                  {p.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to="/design-system"
                className="underline-offset-2 hover:text-ink hover:underline"
              >
                Design system
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
