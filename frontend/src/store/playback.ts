import { create } from 'zustand';
import type { PlaybackMode, Speed, YearRange } from '../features/timeline/playback';

/**
 * Playback is temporary screen state (owner decision, Phase 7): the time *range* lives in the URL,
 * the playhead does not.
 */
interface PlaybackState {
  /** Playhead (astronomical year); null when playback is off and all of the range is shown. */
  year: number | null;
  /** The range fixed when playback started (zooming the timeline doesn't change it). */
  range: YearRange | null;
  playing: boolean;
  mode: PlaybackMode;
  speed: Speed;
  start: (year: number, range: YearRange) => void;
  setYear: (year: number | null) => void;
  setPlaying: (playing: boolean) => void;
  setMode: (mode: PlaybackMode) => void;
  setSpeed: (speed: Speed) => void;
  stop: () => void;
}

export const usePlayback = create<PlaybackState>()((set) => ({
  year: null,
  range: null,
  playing: false,
  mode: 'during',
  speed: 1,
  start: (year, range) => {
    set({ year, range, playing: true });
  },
  setYear: (year) => {
    set({ year });
  },
  setPlaying: (playing) => {
    set({ playing });
  },
  setMode: (mode) => {
    set({ mode });
  },
  setSpeed: (speed) => {
    set({ speed });
  },
  stop: () => {
    set({ year: null, range: null, playing: false });
  },
}));
