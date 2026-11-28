import { Plus } from 'lucide-react';
import { useState } from 'react';
import { TopNav } from '../components/layout/TopNav';
import { Button } from '../components/ui/Button';
import { CategoryBadge } from '../components/ui/CategoryBadge';
import { FilterChip, ToggleChip } from '../components/ui/Chip';
import { Eyebrow } from '../components/ui/Eyebrow';
import { IconButton } from '../components/ui/IconButton';
import { EmptyState, PlaceholderText, SampleDataNotice } from '../components/ui/Notices';
import { SearchField } from '../components/ui/SearchField';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { CATEGORIES } from '../features/events/categories';

const SWATCHES = [
  'paper',
  'paper-raised',
  'paper-sunken',
  'rule',
  'ink',
  'ink-muted',
  'ink-faint',
  'bronze',
  'bronze-soft',
  'focus',
  'danger',
  'ocean',
  'land',
  'land-hover',
  'land-selected',
  'map-border',
  'map-label',
];

const TYPE = [
  ['4xl', 'font-serif text-4xl', 'Display — serif 52'],
  ['3xl', 'font-serif text-3xl', 'Page title — serif 38'],
  ['2xl', 'font-serif text-2xl', 'Panel title — serif 28'],
  ['xl', 'font-serif text-xl', 'Section — serif 22'],
  ['lg', 'text-lg', 'Lead / large body — sans 18'],
  ['base', 'text-base', 'Body — sans 16'],
  ['sm', 'text-sm', 'UI and secondary — sans 14'],
  ['xs', 'text-xs', 'Captions and credits — sans 12'],
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-rule pt-6">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  );
}

export function DesignSystemPage() {
  const [mode, setMode] = useState<'flat' | 'globe'>('globe');
  const [pressed, setPressed] = useState(true);
  const [query, setQuery] = useState('');
  return (
    <div className="min-h-dvh bg-paper">
      <TopNav />
      <main className="mx-auto max-w-6xl space-y-10 px-5 py-10">
        <header className="space-y-2">
          <Eyebrow>Internal reference</Eyebrow>
          <h1 className="text-3xl">Design system</h1>
          <p className="max-w-2xl text-ink-muted">
            Tokens live in <code>src/styles/tokens.css</code>; their contrast is checked by{' '}
            <code>tests/contrast.test.ts</code>. See <code>docs/DESIGN_SYSTEM.md</code>.
          </p>
        </header>

        <Section title="Colour">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {SWATCHES.map((name) => (
              <li key={name} className="text-xs">
                <div
                  className="h-14 border border-rule"
                  style={{ backgroundColor: `var(--color-${name})` }}
                />
                <p className="mt-1 font-semibold">{name}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Categories">
          <p className="text-sm text-ink-muted">
            Every category pairs a colour with an icon and a label. Each colour reaches 4.5:1 on
            paper and 3:1 on land and ocean; white icons reach 4.5:1 on each colour.
          </p>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <CategoryBadge category={c.id} />
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Type">
          <ul className="space-y-3">
            {TYPE.map(([token, cls, note]) => (
              <li key={token} className="flex items-baseline gap-6">
                <span className="w-12 shrink-0 text-xs text-ink-muted">{token}</span>
                <span className={cls}>The Battle of Adwa</span>
                <span className="ml-auto hidden text-xs text-ink-muted md:block">{note}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Controls">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="primary">Primary</Button>
            <Button>Secondary</Button>
            <Button variant="quiet">Quiet</Button>
            <Button disabled>Disabled</Button>
            <Button variant="primary" size="lg">
              Large (44px)
            </Button>
            <IconButton label="Add" tone="floating">
              <Plus aria-hidden className="size-4" />
            </IconButton>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedControl
              label="Projection"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'flat', label: '2D Map' },
                { value: 'globe', label: '3D Globe' },
              ]}
            />
            <ToggleChip
              pressed={pressed}
              onToggle={() => {
                setPressed((p) => !p);
              }}
            >
              Toggle chip
            </ToggleChip>
            <FilterChip label="Medieval" onRemove={() => undefined} />
          </div>
          <SearchField
            label="Search"
            placeholder="Search events, places, people"
            value={query}
            onChange={setQuery}
            className="max-w-sm"
          />
        </Section>

        <Section title="Content states">
          <div className="grid max-w-3xl gap-4">
            <PlaceholderText what="summary" />
            <EmptyState />
            <SampleDataNotice />
          </div>
        </Section>
      </main>
    </div>
  );
}
