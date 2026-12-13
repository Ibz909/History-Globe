import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DateCorrectionNote, EventText } from '../src/components/explorer/EventText';
import type { HistoricalEvent } from '../src/types/event';

const event: HistoricalEvent = {
  id: 'Q1',
  wikidataId: 'Q1',
  title: 'Test event',
  wikidataDescription: null,
  category: 'wars',
  start: {
    year: -215,
    month: null,
    day: null,
    precision: 'year',
    calendar: 'julian',
    approximate: false,
  },
  end: null,
  dateDisputed: false,
  locations: [],
  locationNames: [],
  modernCountries: [],
  sourceUrl: 'https://www.wikidata.org/wiki/Q1',
  status: 'pending_review',
  aiDrafted: true,
  summary: [
    { text: 'First sentence.', cites: [1] },
    { text: 'Second sentence.', cites: [2, 1] },
  ],
  significance: [],
  citations: [
    { title: 'Book A', url: 'https://example.org/a', licence: 'Public domain', locator: '3.83' },
    { title: 'Book B', url: 'https://example.org/b', licence: 'CC0', locator: null },
  ],
};

afterEach(cleanup);

describe('EventText', () => {
  it('renders nothing when no text is written (no empty boxes)', () => {
    const { container } = render(<EventText event={{ ...event, summary: [], citations: [] }} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('links each sentence to its sources and lists them', () => {
    render(<EventText event={event} />);
    expect(screen.getByRole('heading', { name: 'Summary' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Why it matters' })).toBeNull();
    const first = screen.getAllByRole('link', { name: /^Source 1: Book A, 3\.83/ });
    expect(first).toHaveLength(2);
    expect(first[0]).toHaveAttribute('href', 'https://example.org/a');
    const list = screen.getByRole('list', { name: 'Sources for this text' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
  });

  it('says that AI text is unchecked until the editor verifies it', () => {
    const { rerender } = render(<EventText event={event} />);
    expect(screen.getByText(/Drafted with AI.*Not yet checked by the editor/)).toBeInTheDocument();
    rerender(<EventText event={{ ...event, status: 'verified' }} />);
    expect(screen.getByText(/Drafted with AI.*and checked by the editor/)).toBeInTheDocument();
    expect(screen.queryByText(/Not yet checked/)).toBeNull();
  });

  it('keeps the sources box when only the date was corrected', () => {
    render(
      <EventText
        event={{
          ...event,
          summary: [],
          dateCorrection: {
            note: 'Why.',
            cites: [1],
            replacedStart: event.start,
            replacedEnd: null,
          },
        }}
      />,
    );
    expect(screen.queryByRole('heading', { name: 'Summary' })).toBeNull();
    expect(screen.getByRole('list', { name: 'Sources for this text' })).toBeInTheDocument();
  });
});

describe('DateCorrectionNote', () => {
  it("names Wikidata's date and cites the editor's sources", () => {
    render(
      <p>
        <DateCorrectionNote
          correction={{
            note: 'Most manuscripts give 24 August.',
            cites: [2],
            replacedStart: { ...event.start, year: 79, month: 10, day: 24, precision: 'day' },
            replacedEnd: null,
          }}
          citations={event.citations}
        />
      </p>,
    );
    expect(
      screen.getByText(/Wikidata gives 24 October 79 CE\. Most manuscripts give 24 August\./),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Source 2: Book B/ })).toHaveAttribute(
      'href',
      'https://example.org/b',
    );
  });
});
