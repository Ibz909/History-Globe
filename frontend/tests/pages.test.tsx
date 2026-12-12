import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Wordmark } from '../src/components/layout/TopNav';
import { CollectionPage } from '../src/pages/CollectionPage';
import { EventPage } from '../src/pages/EventPage';
import { PrivacyPage } from '../src/pages/info/PrivacyPage';
import { ReportIssuePage } from '../src/pages/info/ReportIssuePage';
import { SourcesPage } from '../src/pages/info/SourcesPage';
import { resetDataCache } from '../src/services/api';

// The map previews need WebGL; the pages' text is what is under test here.
vi.mock('../src/components/pages/MapPreview', () => ({ MapPreview: () => null }));

const summary = (id: string, title: string, year: number) => ({
  id,
  title,
  category: 'wars',
  start: {
    year,
    month: null,
    day: null,
    precision: 'year',
    calendar: 'julian',
    approximate: false,
  },
  end: null,
  date_uncertain: false,
  continent: 'Europe',
  period: 'ancient',
  location: null,
  content_notice: false,
  status: 'imported',
});

const image = {
  file: 'File:Example.jpg',
  page_url: 'https://commons.wikimedia.org/wiki/File:Example.jpg',
  thumb_url: 'https://upload.wikimedia.org/x/Example.jpg',
  width: 640,
  height: 480,
  creator: 'A. Painter',
  credit: '',
  licence: 'CC BY-SA 4.0',
  licence_url: 'https://creativecommons.org/licenses/by-sa/4.0',
  public_domain: false,
  share_alike: true,
  restrictions: '',
  description: '',
};

const ROUTES: Record<string, unknown> = {
  '/data/collections/roman-world.json': {
    slug: 'roman-world',
    title: 'The Roman world',
    subtitle: 'From Carthage to the sack of Rome',
    status: 'pending_review',
    has_intro: false,
    event_count: 2,
    start_year: -217,
    end_year: 410,
    image: null,
    intro: '',
    events: [
      summary('Q6271', 'Second Punic War', -217),
      summary('Q1463845', '410 sack of Rome', 410),
    ],
  },
  '/data/credits.json': [{ event_id: 'Q207250', event_title: 'Battle of Lake Trasimene', image }],
};

beforeEach(() => {
  resetDataCache();
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => {
      const path = url.split('?')[0] ?? url;
      const body = ROUTES[path];
      return Promise.resolve(
        body === undefined
          ? new Response(
              JSON.stringify({ error: { code: 'not_found', message: 'x', details: null } }),
              {
                status: 404,
              },
            )
          : new Response(JSON.stringify(body), {
              headers: { 'content-type': 'application/json' },
            }),
      );
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderAt(path: string, pattern: string, element: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path={pattern} element={element} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('collection page', () => {
  it('lists its events in order, links each page and starts the journey', async () => {
    renderAt('/collections/roman-world', '/collections/:slug', <CollectionPage />);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'The Roman world' }),
    ).toBeInTheDocument();
    const section = screen
      .getByRole('heading', { name: 'The events, in order' })
      .closest('section');
    if (!section) throw new Error('events section missing');
    const list = within(section).getByRole('list');
    const links = within(list).getAllByRole('link');
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/events/Q6271', '/events/Q1463845']);
    expect(screen.getByRole('link', { name: /start the journey/i })).toHaveAttribute(
      'href',
      '/explore?journey=roman-world&step=1',
    );
    // No intro yet: a labelled placeholder, and a note that the selection is unreviewed.
    expect(screen.getByText(/the introduction will be written/i)).toBeInTheDocument();
    expect(screen.getByText(/not yet been reviewed/i)).toBeInTheDocument();
    expect(document.title).toBe('The Roman world — TimeByGlobe');
  });

  it('says so when the collection does not exist', async () => {
    renderAt('/collections/nothing-here', '/collections/:slug', <CollectionPage />);
    expect(
      await screen.findByRole('heading', { name: 'Collection not found' }),
    ).toBeInTheDocument();
  });
});

describe('event page', () => {
  it('rejects a malformed id without asking the API', () => {
    renderAt('/events/not-a-qid', '/events/:id', <EventPage />);
    expect(screen.getByRole('heading', { name: 'Event not found' })).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining('/events/'), expect.anything());
  });
});

describe('branding', () => {
  it('the wordmark is one link named TimeByGlobe, with a decorative icon', () => {
    renderAt('/', '/', <Wordmark />);
    const link = screen.getByRole('link', { name: 'TimeByGlobe' });
    expect(link).toHaveAttribute('href', '/');
    const icon = link.querySelector('img');
    expect(icon).toHaveAttribute('alt', '');
    expect(icon?.getAttribute('src')).toMatch(/brand-icon\.webp$/);
  });
});

describe('supporting pages', () => {
  it('privacy names the host and links its policy', () => {
    renderAt('/privacy', '/privacy', <PrivacyPage />);
    expect(screen.getByRole('heading', { name: 'Hosting and server logs' })).toBeInTheDocument();
    expect(screen.getByText(/hosted on GitHub Pages/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'GitHub Privacy Statement' })).toHaveAttribute(
      'href',
      'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
    );
    expect(screen.queryByText(/not yet publicly hosted/)).not.toBeInTheDocument();
  });

  it('Sources & credits lists every image with creator, licence and source', async () => {
    renderAt('/sources', '/sources', <SourcesPage />);
    const file = await screen.findByRole('link', { name: 'Example.jpg' });
    expect(file).toHaveAttribute('href', image.page_url);
    expect(screen.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveAttribute(
      'href',
      image.licence_url,
    );
    expect(screen.getByText(/A\. Painter/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Battle of Lake Trasimene' })).toHaveAttribute(
      'href',
      '/events/Q207250',
    );
  });

  it('Report an issue links to issue forms that exist in the repository', () => {
    renderAt('/report', '/report', <ReportIssuePage />);
    const links = screen
      .getAllByRole('link')
      .map((a) => a.getAttribute('href') ?? '')
      .filter((h) => h.includes('/issues/new'));
    expect(links).toHaveLength(5);
    for (const href of links) {
      const template = new URL(href).searchParams.get('template') ?? '';
      expect(existsSync(resolve(process.cwd(), '../.github/ISSUE_TEMPLATE', template))).toBe(true);
    }
  });
});
