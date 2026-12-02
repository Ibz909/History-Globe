import { act, cleanup, render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, expect, it } from 'vitest';
import { useUrlParams } from '../src/utils/useUrlParams';

afterEach(cleanup);

it('two updates before a re-render both apply', () => {
  let update: ReturnType<typeof useUrlParams>[1] | null = null;
  let search = '';
  function Probe() {
    update = useUrlParams()[1];
    search = useLocation().search;
    return null;
  }
  render(
    <MemoryRouter initialEntries={['/explore?journey=x']}>
      <Probe />
    </MemoryRouter>,
  );
  act(() => {
    const set = update;
    if (!set) throw new Error('not rendered');
    set((p) => {
      p.set('event', 'Q1');
      return p;
    });
    set(
      (p) => {
        p.set('z', '5');
        return p;
      },
      { replace: true },
    );
  });
  const params = new URLSearchParams(search);
  expect(params.get('journey')).toBe('x');
  expect(params.get('event')).toBe('Q1');
  expect(params.get('z')).toBe('5');
});
