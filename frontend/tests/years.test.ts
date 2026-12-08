import { describe, expect, it } from 'vitest';
import { periodOf } from '../src/features/events/periods';
import { formatYear, fromHistorical, overlapsRange, toHistorical } from '../src/utils/years';

describe('astronomical years', () => {
  it('maps the BCE/CE boundary without a year 0', () => {
    expect(formatYear(1)).toBe('1 CE');
    expect(formatYear(0)).toBe('1 BCE');
    expect(formatYear(-1)).toBe('2 BCE');
    expect(formatYear(-499)).toBe('500 BCE');
  });

  it('never displays year 0', () => {
    for (let y = -50; y <= 50; y++) expect(formatYear(y)).not.toMatch(/^(c\. )?0 /);
  });

  it('round-trips historical and astronomical years', () => {
    for (let y = -3000; y <= 3000; y += 7) expect(fromHistorical(toHistorical(y))).toBe(y);
  });

  it('rejects year 0 and non-integers', () => {
    expect(() => fromHistorical({ year: 0, era: 'BCE' })).toThrow(RangeError);
    expect(() => formatYear(1.5)).toThrow(RangeError);
  });

  it('formats approximate and deep-time years', () => {
    expect(formatYear(-499, { approximate: true })).toBe('c. 500 BCE');
    expect(formatYear(1066)).toBe('1066 CE');
    expect(formatYear(-9999)).toBe('10,000 BCE');
  });
});

describe('overlapsRange', () => {
  it('matches point and multi-year events against a range', () => {
    expect(overlapsRange(-43, null, -100, 0)).toBe(true);
    expect(overlapsRange(1337, 1453, 1400, 1500)).toBe(true); // ends inside
    expect(overlapsRange(1000, 1100, 1200, 1300)).toBe(false);
    expect(overlapsRange(1300, null, 1300, 1300)).toBe(true); // inclusive bounds
  });
});

describe('periodOf', () => {
  it('uses half-open ranges with no gaps or overlaps', () => {
    expect(periodOf(-10000)?.id).toBe('prehistory');
    expect(periodOf(-3001)?.id).toBe('prehistory');
    expect(periodOf(-3000)?.id).toBe('ancient');
    expect(periodOf(499)?.id).toBe('ancient');
    expect(periodOf(500)?.id).toBe('medieval');
    expect(periodOf(1945)?.id).toBe('contemporary');
    expect(periodOf(2025)?.id).toBe('contemporary');
  });
});
