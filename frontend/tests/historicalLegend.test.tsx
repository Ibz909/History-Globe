import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HistoricalLegend } from '../src/components/explorer/HistoricalLegend';
import { MapSettingsMenu } from '../src/components/map/MapSettingsMenu';

afterEach(cleanup);

describe('HistoricalLegend', () => {
  it('shows the year and that modern borders are dimmed', () => {
    render(
      <MemoryRouter>
        <HistoricalLegend at={{ year: 1066, source: 'event' }} />
      </MemoryRouter>,
    );
    const legend = screen.getByRole('region', { name: 'Historical borders' });
    expect(legend).toHaveTextContent('Borders c. 1066 CE (approximate)');
    expect(legend).toHaveTextContent('Year from the selected event.');
    expect(legend).toHaveTextContent('Modern borders, dimmed');
    expect(screen.getByRole('link', { name: 'Cliopatria · Pleiades' })).toHaveAttribute(
      'href',
      '/sources',
    );
  });

  it('asks for a year when there is none', () => {
    render(
      <MemoryRouter>
        <HistoricalLegend at={null} />
      </MemoryRouter>,
    );
    expect(screen.getByText('Choose a year on the timeline to see borders')).toBeInTheDocument();
    expect(screen.queryByText('Modern borders, dimmed')).not.toBeInTheDocument();
  });
});

describe('MapSettingsMenu historical toggle', () => {
  it('reports changes to the page (the URL owns this setting)', () => {
    const onChange = vi.fn();
    render(<MapSettingsMenu historical={{ on: true, onChange }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Map settings' }));
    const box = screen.getByRole('checkbox', { name: /Historical borders/ });
    expect(box).toBeChecked();
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('has no historical toggle where the page offers none', () => {
    render(<MapSettingsMenu />);
    fireEvent.click(screen.getByRole('button', { name: 'Map settings' }));
    expect(screen.queryByRole('checkbox', { name: /Historical borders/ })).not.toBeInTheDocument();
  });
});
