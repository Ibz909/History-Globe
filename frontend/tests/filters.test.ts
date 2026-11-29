import { describe, expect, it } from 'vitest';
import {
  NO_FILTERS,
  activePreset,
  parseFilters,
  presetRange,
  toApiQuery,
  writeFilters,
  type EventFilters,
} from '../src/features/filters/filterUrlState';
import { PERIOD_PRESETS } from '../src/features/events/periods';
import { parseYearInput } from '../src/utils/years';

const parse = (qs: string) => parseFilters(new URLSearchParams(qs));

describe('filter URL state', () => {
  it('round-trips every filter, including BCE years', () => {
    const f: EventFilters = {
      from: -499,
      to: 500,
      categories: ['politics', 'wars'],
      continent: 'Africa',
      country: 'EGY',
      q: 'siege',
    };
    const params = writeFilters(new URLSearchParams('sel=GRC&proj=flat'), f);
    expect(params.get('sel')).toBe('GRC'); // unrelated keys kept
    expect(params.get('cat')).toBe('wars,politics'); // canonical order
    expect(parseFilters(params)).toEqual({ ...f, categories: ['wars', 'politics'] });
  });

  it('omits defaults so links stay short', () => {
    expect(writeFilters(new URLSearchParams(), NO_FILTERS).toString()).toBe('');
  });

  it('ignores invalid values instead of guessing', () => {
    expect(parse('from=abc&to=1.5&cat=sport&cont=Atlantis&in=gb&q=')).toEqual(NO_FILTERS);
    expect(parse('from=10&to=5')).toEqual(NO_FILTERS); // impossible range dropped
    expect(parse('q=' + 'x'.repeat(150)).q).toHaveLength(100);
  });

  it('builds the API query with repeated categories', () => {
    expect(toApiQuery({ ...NO_FILTERS, from: -499, categories: ['wars', 'art'] })).toBe(
      'from=-499&category=wars&category=art',
    );
  });
});

describe('period presets as filters', () => {
  it('turn half-open periods into inclusive ranges and are recognised again', () => {
    const medieval = PERIOD_PRESETS.find((p) => p.id === 'medieval');
    expect(medieval && presetRange(medieval)).toEqual({ from: 500, to: 1499 });
    const prehistory = PERIOD_PRESETS.find((p) => p.id === 'prehistory');
    expect(prehistory && presetRange(prehistory)).toEqual({ from: null, to: -3001 });
    expect(activePreset({ ...NO_FILTERS, from: 500, to: 1499 })?.id).toBe('medieval');
    expect(activePreset({ ...NO_FILTERS, from: 500, to: 1500 })).toBeUndefined();
  });
});

describe('parseYearInput', () => {
  it('converts typed years and eras to astronomical years', () => {
    expect(parseYearInput('500', 'BCE')).toBe(-499);
    expect(parseYearInput('1', 'BCE')).toBe(0);
    expect(parseYearInput('1', 'CE')).toBe(1);
    expect(parseYearInput(' 10,000 ', 'BCE')).toBe(-9999);
    expect(parseYearInput('', 'CE')).toBeNull();
  });

  it('rejects year 0, negatives and non-numbers', () => {
    expect(() => parseYearInput('0', 'CE')).toThrow(RangeError);
    expect(() => parseYearInput('-5', 'CE')).toThrow(RangeError);
    expect(() => parseYearInput('12a', 'BCE')).toThrow(RangeError);
  });
});
