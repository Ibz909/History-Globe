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

  it('encodes ids in paths', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response('{}', { status: 200 })));
    vi.stubGlobal('fetch', fetchMock);
    await api.event('Q1/../x');
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/events/Q1%2F..%2Fx', expect.anything());
  });
});
