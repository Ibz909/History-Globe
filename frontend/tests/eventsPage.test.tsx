import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EventsPage } from '../src/pages/EventsPage';
import { resetDataCache } from '../src/services/api';

const event = (id: string, title: string, year: number, category: string, text: string) => ({
  id,
  title,
  category,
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
  period: 'x',
  location: { lng: 0, lat: 0 },
  content_notice: false,
  status: 'imported',
  countries: [],
  search_text: text,
});

const EVENTS = [
  event('Q3', 'Battle of Hastings', 1066, 'wars', 'Battle of Hastings Norman conquest'),
  event('Q1', 'Battle of Marathon', -489, 'wars', 'Battle of Marathon Greece Persia'),
  event('Q2', 'Founding of a city', 753, 'politics', 'Founding of a city'),
];

beforeEach(() => {
  resetDataCache();
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        url.split('?')[0]?.endsWith('/data/events.json')
          ? new Response(JSON.stringify(EVENTS), {
              headers: { 'content-type': 'application/json' },
            })
          : new Response('{}', { status: 404 }),
      ),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function Location() {
  return <output data-testid="location">{useLocation().search}</output>;
}

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/events"
            element={
              <>
                <EventsPage />
                <Location />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('events page', () => {
  it('lists every event by period and century, with links to its page and the map', async () => {
    renderAt('/events');
    expect(await screen.findByRole('heading', { level: 2, name: /Ancient/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /Medieval/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '5th century BCE' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '11th century CE' })).toBeInTheDocument();

    const results = screen.getByRole('region', { name: 'Results' });
    const titles = within(results)
      .getAllByRole('link')
      .filter((a) => a.getAttribute('href')?.startsWith('/events/'))
      .map((a) => a.textContent);
    expect(titles).toEqual(['Battle of Marathon', 'Founding of a city', 'Battle of Hastings']);
    expect(within(results).getByText('3')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Show on map: Battle of Hastings' })).toHaveAttribute(
      'href',
      '/explore?event=Q3',
    );
    expect(screen.getByRole('link', { name: 'View on the map' })).toHaveAttribute(
      'href',
      '/explore',
    );
    expect(document.title).toBe('Events — History Globe');
  });

  it('applies the URL filters and carries them to the map', async () => {
    renderAt('/events?cat=wars&from=1000');
    expect(await screen.findByRole('link', { name: 'Battle of Hastings' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Battle of Marathon' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View these events on the map' })).toHaveAttribute(
      'href',
      '/explore?from=1000&cat=wars',
    );
    expect(screen.getByRole('link', { name: 'Show on map: Battle of Hastings' })).toHaveAttribute(
      'href',
      '/explore?from=1000&cat=wars&event=Q3',
    );
  });

  it('writes filter changes to the URL', async () => {
    renderAt('/events');
    await screen.findByRole('link', { name: 'Battle of Hastings' });
    fireEvent.click(screen.getByRole('checkbox', { name: /Politics & government/ }));
    expect(await screen.findByTestId('location')).toHaveTextContent('?cat=politics');
    expect(await screen.findByRole('link', { name: 'Founding of a city' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Battle of Hastings' })).not.toBeInTheDocument();
  });

  it('says so when nothing matches, with a way back', async () => {
    renderAt('/events?q=zzzzzz');
    expect(await screen.findByText(/No events match these filters/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Reset all filters' }));
    expect(await screen.findByRole('link', { name: 'Battle of Hastings' })).toBeInTheDocument();
  });
});
