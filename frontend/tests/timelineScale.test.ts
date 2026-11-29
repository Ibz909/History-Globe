import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VIEW,
  MIN_SPAN,
  niceStep,
  panView,
  ticks,
  viewAround,
  yearToFraction,
  zoomView,
} from '../src/features/timeline/scale';

const BOUNDS = { min: -80000, max: 2030 };

describe('ticks', () => {
  it('never label a year 0, at any zoom level', () => {
    for (const span of [20, 50, 120, 700, 3000, 5029, 20000, 82030]) {
      for (const centre of [-70000, -3000, -50, 0, 1, 40, 1066, 1990]) {
        const view = { start: centre - span / 2, end: centre + span / 2 };
        for (const t of ticks(view)) {
          expect(t.label).not.toMatch(/^0 /);
          expect(t.year).toBeGreaterThanOrEqual(view.start);
          expect(t.year).toBeLessThanOrEqual(view.end);
        }
        const n = ticks(view).length;
        expect(n).toBeGreaterThanOrEqual(3);
        expect(n).toBeLessThanOrEqual(16);
      }
    }
  });

  it('places ticks on round historical years either side of the era boundary', () => {
    const labels = ticks({ start: -1600, end: 1600 }).map((t) => t.label);
    expect(labels).toContain('500 BCE');
    expect(labels).toContain('500 CE');
    expect(labels).not.toContain('499 BCE');
  });

  it('goes down to single years when zoomed in', () => {
    const labels = ticks({ start: 1789, end: 1809 }).map((t) => t.label);
    expect(labels).toContain('1800 CE');
    expect(niceStep(20)).toBeLessThanOrEqual(5);
  });

  it('uses grouped digits for deep time', () => {
    expect(ticks({ start: -79000, end: -60000 }).some((t) => t.label.includes(','))).toBe(true);
  });
});

describe('view maths', () => {
  it('zooms around an anchor year without moving it', () => {
    const v = zoomView(DEFAULT_VIEW, 0.5, 1000, BOUNDS);
    expect(yearToFraction(1000, v)).toBeCloseTo(yearToFraction(1000, DEFAULT_VIEW));
    expect(v.end - v.start).toBeCloseTo((DEFAULT_VIEW.end - DEFAULT_VIEW.start) / 2);
  });

  it('respects the minimum span and the data bounds', () => {
    const tight = zoomView({ start: 1000, end: 1030 }, 0.01, 1015, BOUNDS);
    expect(tight.end - tight.start).toBeCloseTo(MIN_SPAN);
    const wide = zoomView(DEFAULT_VIEW, 1000, 0, BOUNDS);
    expect(wide).toEqual({ start: BOUNDS.min, end: BOUNDS.max });
    expect(panView(DEFAULT_VIEW, 1e6, BOUNDS).end).toBe(BOUNDS.max);
  });

  it('frames a range with a margin', () => {
    const v = viewAround(1791, 1804, BOUNDS);
    expect(v.start).toBeLessThan(1791);
    expect(v.end).toBeGreaterThan(1804);
  });
});
