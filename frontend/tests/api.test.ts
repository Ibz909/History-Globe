import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NO_FILTERS } from '../src/features/filters/filterUrlState';
import { ApiError, api, resetDataCache } from '../src/services/api';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const event = (id: string, year: number, category = 'wars') => ({
  id,
  title: id,
  category,
  continent: 'Europe',
  start: { year },
  end: null,
  countries: ['FRA'],
  search_text: id,
});

beforeEach(resetDataCache);
afterEach(() => vi.unstubAllGlobals());

describe('static data client', () => {
  it('reports a missing event file as not found', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('Not Found', { status: 404 }))),
    );
    await expect(api.event('Q0')).rejects.toMatchObject({ status: 404, code: 'not_found' });
  });

  it("treats a dev server's HTML fallback as not found", async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response('<!doctype html>', { headers: { 'content-type': 'text/html' } }),
        ),
      ),
    );
    await expect(api.event('Q0')).rejects.toMatchObject({ status: 404, code: 'not_found' });
  });

  it('reports other failures as unavailable, and fetches again after one', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('Bad Gateway', { status: 502 }))
      .mockResolvedValueOnce(json([event('Q1', 10)]));
    vi.stubGlobal('fetch', fetchMock);
    const error = await api.events(NO_FILTERS).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, code: 'unavailable' });
    expect((await api.events(NO_FILTERS)).total).toBe(1);
  });

  it('loads the events file once and filters in the browser', async () => {
    const fetchMock = vi.fn(() =>
      Promise.resolve(json([event('Q1', -600), event('Q2', -300), event('Q3', 1066, 'science')])),
    );
    vi.stubGlobal('fetch', fetchMock);
    const bce = await api.events({ ...NO_FILTERS, from: -499, to: 0 });
    expect(bce).toMatchObject({ total: 1, offset: 0 });
    expect(bce.items.map((e) => e.id)).toEqual(['Q2']);
    const science = await api.countryEvents('FRA', { ...NO_FILTERS, categories: ['science'] });
    expect(science.items.map((e) => e.id)).toEqual(['Q3']);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/data/events.json', expect.anything());
  });

  it('splits an event file into the detail and its related events', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json({ id: 'Q1', title: 'One', related: [] })));
    vi.stubGlobal('fetch', fetchMock);
    expect(await api.event('Q1')).toEqual({ id: 'Q1', title: 'One' });
    expect(await api.related('Q1')).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('encodes ids in file names', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json({ related: [] })));
    vi.stubGlobal('fetch', fetchMock);
    await api.event('Q1/../x');
    expect(fetchMock).toHaveBeenCalledWith('/data/events/Q1%2F..%2Fx.json', expect.anything());
  });
});
