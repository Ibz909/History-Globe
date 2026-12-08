import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GlobalSearch } from '../src/components/explorer/GlobalSearch';
import { loadCountries } from '../src/features/countries/countryIndex';
import { resetDataCache } from '../src/services/api';

const marathon = {
  id: 'Q31900',
  title: 'Battle of Marathon',
  category: 'wars',
  start: {
    year: -489,
    month: 9,
    day: 12,
    precision: 'day',
    calendar: 'julian',
    approximate: false,
  },
  end: null,
  date_uncertain: true,
  continent: 'Europe',
  period: 'ancient',
  location: { lng: 23.98, lat: 38.12 },
  content_notice: false,
  status: 'imported',
  countries: ['GRC'],
  search_text: 'Battle of Marathon Marathon',
};

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });

beforeEach(async () => {
  await loadCountries(); // the index is a lazy chunk; load it before rendering
  resetDataCache();
  // Event search runs in the browser over the exported files (countries come from the index).
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) => Promise.resolve(json(url.endsWith('events.json') ? [marathon] : []))),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function setup() {
  const onSelectCountry = vi.fn();
  const onSelectEvent = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <GlobalSearch onSelectCountry={onSelectCountry} onSelectEvent={onSelectEvent} />
    </QueryClientProvider>,
  );
  const input = screen.getByRole('combobox', { name: 'Search countries and events' });
  return { input, onSelectCountry, onSelectEvent };
}

describe('GlobalSearch', () => {
  it('finds countries instantly by alternative name and selects with the keyboard', async () => {
    const { input, onSelectCountry } = setup();
    act(() => {
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: 'Deutschland' } });
    });
    const countries = await screen.findByRole('group', { name: 'Countries' });
    expect(within(countries).getByText('Also: Deutschland')).toBeInTheDocument();
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelectCountry).toHaveBeenCalledWith(expect.objectContaining({ id: 'DEU' }));
  });

  it('lists events from the API after the debounce, grouped separately', async () => {
    const { input, onSelectEvent } = setup();
    act(() => {
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: 'marathon' } });
    });
    const events = await screen.findByRole('group', { name: 'Events' }, { timeout: 2000 });
    expect(within(events).getByText('Battle of Marathon')).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-expanded', 'true');
    // The only option is the event: Enter chooses it.
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelectEvent).toHaveBeenCalledWith(expect.objectContaining({ id: 'Q31900' }));
  });

  it('says clearly when nothing matches, and Escape closes the list', async () => {
    const { input } = setup();
    act(() => {
      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: 'zzqxv' } });
    });
    expect(await screen.findByText(/Nothing matches “zzqxv”/, {}, { timeout: 2000 })).toBeVisible();
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });
});
