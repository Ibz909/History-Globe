/**
 * Period presets (SPEC §7). Boundaries are conventional, approximate and region-dependent;
 * the UI labels them as such. Years are astronomical (1 BCE = 0).
 */
export interface PeriodPreset {
  id: string;
  label: string;
  start: number;
  end: number;
}

export const PERIOD_PRESETS: readonly PeriodPreset[] = [
  { id: 'prehistory', label: 'Prehistory', start: -9999, end: -3000 },
  { id: 'ancient', label: 'Ancient', start: -2999, end: 500 },
  { id: 'medieval', label: 'Medieval', start: 500, end: 1500 },
  { id: 'early-modern', label: 'Early modern', start: 1500, end: 1800 },
  { id: 'modern', label: 'Modern', start: 1800, end: 1945 },
  { id: 'contemporary', label: 'Contemporary', start: 1945, end: 2025 },
];
