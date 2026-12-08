import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FilterPanel } from '../src/components/explorer/FilterPanel';
import { YearRangeInput } from '../src/components/explorer/YearRangeInput';
import { NO_FILTERS, type EventFilters } from '../src/features/filters/filterUrlState';

afterEach(cleanup);

function wrap(ui: ReactNode) {
  return <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>;
}

function renderPanel(filters: EventFilters = NO_FILTERS) {
  const onChange = vi.fn();
  const onReset = vi.fn();
  render(
    wrap(
      <FilterPanel
        filters={filters}
        onChange={onChange}
        onReset={onReset}
        total={12}
        loading={false}
        categoryCounts={{ wars: 48 }}
        countryName={(id) => (id === 'EGY' ? 'Egypt' : id)}
      />,
    ),
  );
  return { onChange, onReset };
}

describe('FilterPanel', () => {
  it('toggles a category and announces the match count', () => {
    const { onChange } = renderPanel();
    fireEvent.click(screen.getByRole('checkbox', { name: /Wars & conflicts/ }));
    expect(onChange).toHaveBeenCalledWith({ categories: ['wars'] });
    expect(screen.getByRole('status')).toHaveTextContent('12 events');
  });

  it('applies and clears a period preset', () => {
    const { onChange } = renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Medieval' }));
    expect(onChange).toHaveBeenCalledWith({ from: 500, to: 1499 });
  });

  it('marks the active preset as pressed and shows removable chips', () => {
    const { onChange, onReset } = renderPanel({
      ...NO_FILTERS,
      from: 500,
      to: 1499,
      categories: ['wars'],
      country: 'EGY',
    });
    expect(screen.getByRole('button', { name: 'Medieval' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const chips = screen.getByRole('region', { name: 'Active filters' });
    fireEvent.click(within(chips).getByRole('button', { name: 'Remove filter: In Egypt' }));
    expect(onChange).toHaveBeenCalledWith({ country: null });
    fireEvent.click(within(chips).getByRole('button', { name: 'Remove filter: Medieval' }));
    expect(onChange).toHaveBeenCalledWith({ from: null, to: null });
    fireEvent.click(screen.getByRole('button', { name: 'Reset all' }));
    expect(onReset).toHaveBeenCalled();
    expect(screen.getByRole('status')).toHaveTextContent('12 events match');
  });

  it('disables Reset all when nothing is filtered', () => {
    renderPanel();
    expect(screen.getByRole('button', { name: 'Reset all' })).toBeDisabled();
  });

  it('writes the text filter after a short pause', () => {
    vi.useFakeTimers();
    try {
      const { onChange } = renderPanel();
      fireEvent.change(screen.getByLabelText('Filter events by text'), {
        target: { value: 'siege' },
      });
      expect(onChange).not.toHaveBeenCalled();
      vi.advanceTimersByTime(350);
      expect(onChange).toHaveBeenCalledWith({ q: 'siege' });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('YearRangeInput', () => {
  it('turns "500 BCE – 1 CE" into astronomical years', () => {
    const onApply = vi.fn();
    render(<YearRangeInput from={null} to={null} onApply={onApply} />);
    const fromYear = screen.getByRole('textbox', { name: 'From' });
    const toYear = screen.getByRole('textbox', { name: 'To' });
    fireEvent.change(fromYear, { target: { value: '500' } });
    fireEvent.change(screen.getByLabelText('From era'), { target: { value: 'BCE' } });
    fireEvent.change(toYear, { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply years' }));
    expect(onApply).toHaveBeenCalledWith({ from: -499, to: 1 });
  });

  it('shows an error for year 0 or a backwards range, and applies nothing', () => {
    const onApply = vi.fn();
    render(<YearRangeInput from={null} to={null} onApply={onApply} />);
    const fromYear = screen.getByRole('textbox', { name: 'From' });
    const toYear = screen.getByRole('textbox', { name: 'To' });
    fireEvent.change(fromYear, { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply years' }));
    expect(screen.getByRole('alert')).toHaveTextContent('no year 0');
    fireEvent.change(fromYear, { target: { value: '1900' } });
    fireEvent.change(toYear, { target: { value: '1800' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply years' }));
    expect(screen.getByRole('alert')).toHaveTextContent('must not be after');
    expect(onApply).not.toHaveBeenCalled();
  });

  it('shows applied BCE years back as BCE', () => {
    render(<YearRangeInput from={-499} to={null} onApply={vi.fn()} />);
    expect(screen.getByRole('textbox', { name: 'From' })).toHaveValue('500');
    expect(screen.getByLabelText('From era')).toHaveValue('BCE');
  });
});
