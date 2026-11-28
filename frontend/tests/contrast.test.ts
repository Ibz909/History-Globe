import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// Reads the real token file (Vitest runs from frontend/), so the check can never drift.
const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const tokens = Object.fromEntries(
  [...css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]),
) as Record<string, string>;

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const color = (name: string): string => {
  const value = tokens[name];
  if (!value) throw new Error(`Missing token --color-${name}`);
  return value;
};

const TEXT = 4.5; // WCAG AA body text
const NON_TEXT = 3; // WCAG AA UI components, graphics, large text
const surfaces = ['paper', 'paper-raised', 'paper-sunken'];
const categories = Object.keys(tokens).filter((k) => k.startsWith('cat-'));
const political = Object.keys(tokens).filter((k) => k.startsWith('pol-'));

describe('design token contrast (WCAG 2.2 AA)', () => {
  it('has all 12 category colours', () => {
    expect(categories).toHaveLength(12);
  });

  it.each(surfaces.flatMap((s) => ['ink', 'ink-muted', 'bronze', 'danger'].map((t) => [t, s])))(
    'text %s on %s ≥ 4.5:1',
    (text, surface) => {
      expect(contrast(color(text), color(surface))).toBeGreaterThanOrEqual(TEXT);
    },
  );

  it.each(surfaces.flatMap((s) => ['focus', 'ink-faint'].map((t) => [t, s])))(
    'non-text %s on %s ≥ 3:1',
    (fg, surface) => {
      expect(contrast(color(fg), color(surface))).toBeGreaterThanOrEqual(NON_TEXT);
    },
  );

  it.each(categories)('category %s is readable as text and visible on the map', (cat) => {
    const c = color(cat);
    expect(contrast(c, color('paper'))).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(c, color('paper-raised'))).toBeGreaterThanOrEqual(TEXT);
    expect(contrast(c, color('land'))).toBeGreaterThanOrEqual(NON_TEXT);
    expect(contrast(c, color('ocean'))).toBeGreaterThanOrEqual(NON_TEXT);
    expect(contrast(c, '#ffffff')).toBeGreaterThanOrEqual(TEXT); // white icon inside a marker
  });

  it('map labels are readable on every land fill and on the ocean', () => {
    expect(political).toHaveLength(7);
    for (const bg of ['land', 'land-hover', 'land-selected', 'ocean', ...political]) {
      expect(contrast(color('map-label'), color(bg))).toBeGreaterThanOrEqual(TEXT);
    }
    expect(contrast(color('ocean-label'), color('ocean'))).toBeGreaterThanOrEqual(TEXT);
  });

  it('borders are visible on the natural land colour', () => {
    expect(contrast(color('map-border'), color('land'))).toBeGreaterThanOrEqual(NON_TEXT);
  });
});
