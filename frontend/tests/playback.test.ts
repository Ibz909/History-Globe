import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  activePoints,
  alignStart,
  firstYear,
  isActive,
  nextYear,
  previousYear,
  stepFor,
  stepWindow,
} from '../src/features/timeline/playback';

interface SeedEvent {
  id: string;
  start: { year: number };
  end: { year: number } | null;
  locations: { lng: number; lat: number }[];
}
const seed = (
  JSON.parse(readFileSync(resolve(process.cwd(), '../data/seed/events.json'), 'utf8')) as {
    events: SeedEvent[];
  }
).events;

describe('steps', () => {
  it('chooses round step sizes for the range', () => {
    expect(stepFor({ from: 1900, to: 1999 })).toBe(5);
    expect(stepFor({ from: -2999, to: 2030 })).toBe(200);
    expect(stepFor({ from: 1914, to: 1918 })).toBe(1);
  });

  it('moves through the range and stops at its end', () => {
    const range = { from: 1900, to: 1999 };
    expect(nextYear(1900, range)).toBe(1905);
    expect(nextYear(1995, range)).toBeNull();
    expect(previousYear(1900, range)).toBe(1900);
    expect(previousYear(1910, range)).toBe(1905);
    expect(stepWindow(1995, range)).toEqual({ from: 1995, to: 1999 });
  });

  it('starts steps on round years and crosses 1 BCE → 1 CE without a year 0', () => {
    // 3000 BCE – 2030 CE: 200-year steps starting at 3000 BCE (astronomical −2999)
    const range = { from: -2999, to: 2030 };
    expect(firstYear(range)).toBe(-2999);
    expect(nextYear(-2999, range)).toBe(-2799); // 2800 BCE
    // last BCE step 200 BCE – 1 BCE, then 1 CE – 199 CE, then 200 CE …
    expect(stepWindow(-199, range)).toEqual({ from: -199, to: 0 });
    expect(nextYear(-199, range)).toBe(1);
    expect(stepWindow(1, range)).toEqual({ from: 1, to: 199 });
    expect(nextYear(1, range)).toBe(200);
    expect(alignStart(1903, 5)).toBe(1900);
    expect(alignStart(-489, 100)).toBe(-499); // 490 BCE → step from 500 BCE
  });

  it('covers every year of the range exactly once', () => {
    const range = { from: -2999, to: 2030 };
    let covered = 0;
    for (let y: number | null = firstYear(range); y !== null; y = nextYear(y, range)) {
      const w = stepWindow(y, range);
      covered += w.to - w.from + 1;
    }
    expect(covered).toBe(range.to - range.from + 1);
  });
});

describe('modes', () => {
  it('during: a multi-year event is active in every step it overlaps', () => {
    // Haitian Revolution 1791–1804, over 1700–1899 (10-year steps)
    const range = { from: 1700, to: 1899 };
    expect(stepFor(range)).toBe(10);
    const active = [1780, 1790, 1800, 1810].map((y) =>
      isActive(1791, 1804, 'during', stepWindow(y, range)),
    );
    expect(active).toEqual([false, true, true, false]);
  });

  it('cumulative: once started, an event stays active', () => {
    const range = { from: 1700, to: 1899 };
    expect(isActive(1791, 1804, 'cumulative', stepWindow(1780, range))).toBe(false);
    expect(isActive(1791, 1804, 'cumulative', stepWindow(1890, range))).toBe(true);
  });

  it('matches the API overlap rule on the real seed (single-year steps)', () => {
    for (const year of [-489, 0, 79, 1066, 1453, 1800, 1945]) {
      const expected = seed.filter(
        (e) => e.start.year <= year && (e.end?.year ?? e.start.year) >= year,
      );
      const got = seed.filter((e) =>
        isActive(e.start.year, e.end?.year ?? null, 'during', { from: year, to: year }),
      );
      expect(got.map((e) => e.id)).toEqual(expected.map((e) => e.id));
    }
  });

  it('filters map points client-side', () => {
    const data = {
      type: 'FeatureCollection' as const,
      features: [1066, 1453].map((y) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [0, 0] },
        properties: { start_year: y, end_year: y },
      })),
    };
    expect(activePoints(data, 'during', { from: 1400, to: 1499 }).features).toHaveLength(1);
    expect(activePoints(data, 'cumulative', { from: 1400, to: 1499 }).features).toHaveLength(2);
  });
});
