import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RelatedEvents } from '../src/components/explorer/RelatedEvents';
import type { ApiRelated } from '../src/types/api';

afterEach(cleanup);

const related: ApiRelated[] = [
  {
    relation: 'part_of',
    event: {
      id: 'Q2',
      title: 'Second World War',
      category: 'wars',
      start: {
        year: 1939,
        month: 9,
        day: 1,
        precision: 'day',
        calendar: 'gregorian',
        approximate: false,
      },
      end: {
        year: 1945,
        month: 9,
        day: 2,
        precision: 'day',
        calendar: 'gregorian',
        approximate: false,
      },
      date_uncertain: false,
      continent: null,
      period: 'modern',
      location: null,
      content_notice: true,
      status: 'imported',
    },
  },
];

describe('RelatedEvents', () => {
  it('lists related events with their relation and opens one on click', () => {
    const onSelectEvent = vi.fn();
    render(<RelatedEvents related={related} loading={false} onSelectEvent={onSelectEvent} />);
    expect(screen.getByText('Part of')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Second World War/ }));
    expect(onSelectEvent).toHaveBeenCalledWith('Q2');
  });

  it('shows loading and empty states', () => {
    const { rerender } = render(
      <RelatedEvents related={undefined} loading onSelectEvent={vi.fn()} />,
    );
    expect(screen.getByText('Loading related events…')).toBeInTheDocument();
    rerender(<RelatedEvents related={[]} loading={false} onSelectEvent={vi.fn()} />);
    expect(screen.getByText('No related events in the current dataset yet.')).toBeInTheDocument();
  });
});
