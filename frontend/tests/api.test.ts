import { afterEach, describe, expect, it, vi } from 'vitest';
import { NO_FILTERS } from '../src/features/filters/filterUrlState';
import { ApiError, api } from '../src/services/api';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('api client', () => {
  it('turns the API error shape into an ApiError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({ error: { code: 'not_found', message: 'No event Q0', details: null } }),
            {
              status: 404,
            },
          ),
        ),
      ),
    );
    await expect(api.event('Q0')).rejects.toMatchObject({ status: 404, code: 'not_found' });
  });

  it('reports an unavailable service when the response is not JSON (e.g. proxy 502)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response('Bad Gateway', { status: 502 }))),
    );
    const error = await api.events(NO_FILTERS).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, code: 'unavailable' });
  });

  it('fetches every page of a list, not just the first (433 events > one page of 200)', async () => {
    const urls: string[] = [];
    const fetchMock = vi.fn((input: string) => {
      urls.push(input);
      const offset = Number(new URL(input, 'http://x').searchParams.get('offset'));
      const count = Math.max(0, Math.min(200, 433 - offset));
      const items = Array.from({ length: count }, (_, i) => ({ id: `Q${offset + i + 1}` }));
      return Promise.resolve(
        new Response(JSON.stringify({ items, total: 433, limit: 200, offset }), { status: 200 }),
      );
    });
    vi.stubGlobal('fetch', fetchMock);
    const page = await api.events({ ...NO_FILTERS, from: -499 });
    expect(page.total).toBe(433);
    expect(page.items).toHaveLength(433);
    expect(page.items.at(-1)).toEqual({ id: 'Q433' });
    expect(urls.map((u) => new URL(u, 'http://x').searchParams.get('offset'))).toEqual([
      '0',
      '200',
      '400',
    ]);
    expect(urls.every((u) => u.includes('from=-499') && u.includes('limit=200'))).toBe(true);
  });

  it('encodes ids in paths', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response('{}', { status: 200 })));
    vi.stubGlobal('fetch', fetchMock);
    await api.event('Q1/../x');
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/events/Q1%2F..%2Fx', expect.anything());
  });
});
