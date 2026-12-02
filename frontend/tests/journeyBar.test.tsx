import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JourneyBar } from '../src/components/explorer/JourneyBar';
import type { ApiEventSummary } from '../src/types/api';

const event = (id: string, title: string, year: number, mapped: boolean): ApiEventSummary => ({
  id,
  title,
  category: 'space',
  start: {
    year,
    month: null,
    day: null,
    precision: 'year',
    calendar: 'gregorian',
    approximate: false,
  },
  end: null,
  date_uncertain: false,
  continent: null,
  period: 'contemporary',
  location: mapped ? { lng: 0, lat: 0 } : null,
  content_notice: false,
  status: 'imported',
});

const EVENTS = [
  event('Q1', 'First', 1957, true),
  event('Q2', 'Second', 1961, false),
  event('Q3', 'Third', 1969, true),
];

function renderBar(step: number) {
  const onStep = vi.fn();
  const onExit = vi.fn();
  render(
    <MemoryRouter>
      <JourneyBar
        slug="space-race"
        title="The Space Race"
        step={step}
        events={EVENTS}
        period="Contemporary"
        onStep={onStep}
        onExit={onExit}
      />
    </MemoryRouter>,
  );
  return { onStep, onExit };
}

afterEach(cleanup);

describe('JourneyBar', () => {
  it('shows progress and the current event; Back is disabled on the first step', () => {
    const { onStep } = renderBar(1);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', 'Step 1 of 3');
    expect(screen.getByText('First')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /back/i })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(onStep).toHaveBeenCalledWith(2);
  });

  it('says when a step has no mapped point', () => {
    renderBar(2);
    expect(screen.getByText('No mapped point for this event.')).toBeInTheDocument();
  });

  it('finishes on the last step and can be exited at any time', () => {
    const { onExit, onStep } = renderBar(3);
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(onExit).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onStep).toHaveBeenCalledWith(2);
    fireEvent.click(screen.getByRole('button', { name: 'Exit the journey' }));
    expect(onExit).toHaveBeenCalledTimes(2);
  });

  it('links back to the collection page', () => {
    renderBar(1);
    expect(screen.getByRole('link', { name: 'The Space Race' })).toHaveAttribute(
      'href',
      '/collections/space-race',
    );
  });
});
