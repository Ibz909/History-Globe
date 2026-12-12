import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PlaybackControls } from '../src/components/explorer/PlaybackControls';
import { RangeHandle } from '../src/components/explorer/RangeHandle';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('RangeHandle', () => {
  function setup(value = -499) {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    render(
      <RangeHandle
        label="Start of time range"
        value={value}
        min={-3000}
        max={2030}
        fraction={0.5}
        step={25}
        onChange={onChange}
        onCommit={onCommit}
        onPointerDown={vi.fn()}
      />,
    );
    return {
      slider: screen.getByRole('slider', { name: 'Start of time range' }),
      onChange,
      onCommit,
    };
  }

  it('speaks BCE years, never negative numbers', () => {
    const { slider } = setup(-499);
    expect(slider).toHaveAttribute('aria-valuetext', '500 BCE');
    expect(slider).toHaveAttribute('aria-valuenow', '-499');
  });

  it('moves by a step, a large step, and to the ends', () => {
    const { slider, onChange } = setup(1000);
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(1025);
    fireEvent.keyDown(slider, { key: 'PageDown' });
    expect(onChange).toHaveBeenLastCalledWith(750);
    fireEvent.keyDown(slider, { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(-3000);
    fireEvent.keyDown(slider, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(2030);
  });

  it('commits after a pause or on blur, not on every key press', () => {
    vi.useFakeTimers();
    const { slider, onCommit } = setup(1000);
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    fireEvent.keyUp(slider, { key: 'ArrowRight' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    fireEvent.keyUp(slider, { key: 'ArrowRight' });
    expect(onCommit).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(700);
    });
    expect(onCommit).toHaveBeenCalledTimes(1);
    fireEvent.blur(slider);
    expect(onCommit).toHaveBeenCalledTimes(2);
  });
});

describe('PlaybackControls', () => {
  const handlers = () => ({
    onPlayPause: vi.fn(),
    onRestart: vi.fn(),
    onStepBack: vi.fn(),
    onStepForward: vi.fn(),
    onStop: vi.fn(),
    onMode: vi.fn(),
    onSpeed: vi.fn(),
  });

  it('shows the step being played and its event count', () => {
    const h = handlers();
    render(
      <PlaybackControls
        {...h}
        window={{ from: -199, to: 0 }}
        range={{ from: -2999, to: 2030 }}
        playing
        mode="during"
        speed={1}
        activeCount={2}
      />,
    );
    expect(screen.getByText('200 BCE – 1 BCE')).toBeInTheDocument();
    expect(screen.getByText('2 events')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    expect(h.onPlayPause).toHaveBeenCalled();
  });

  it('offers both modes, speeds, stepping and a way back to the whole range', () => {
    const h = handlers();
    render(
      <PlaybackControls
        {...h}
        window={{ from: 1900, to: 1904 }}
        range={{ from: 1900, to: 1999 }}
        playing={false}
        mode="during"
        speed={1}
        activeCount={0}
      />,
    );
    fireEvent.click(screen.getByRole('radio', { name: 'Cumulative' }));
    expect(h.onMode).toHaveBeenCalledWith('cumulative');
    fireEvent.change(screen.getByLabelText('Speed'), { target: { value: '2' } });
    expect(h.onSpeed).toHaveBeenCalledWith(2);
    fireEvent.click(screen.getByRole('button', { name: 'Step forward' }));
    fireEvent.click(screen.getByRole('button', { name: 'Step back' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restart playback' }));
    expect(h.onStepForward).toHaveBeenCalled();
    expect(h.onStepBack).toHaveBeenCalled();
    expect(h.onRestart).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Show whole range' }));
    expect(h.onStop).toHaveBeenCalled();
    // Paused: the step is announced politely.
    expect(screen.getByText(/Showing 1900 CE – 1904 CE, 0 events/)).toBeInTheDocument();
  });

  it('is disabled when there is nothing to play', () => {
    render(
      <PlaybackControls
        {...handlers()}
        window={null}
        range={null}
        playing={false}
        mode="during"
        speed={1}
        activeCount={null}
      />,
    );
    expect(screen.getByRole('button', { name: 'Play through time' })).toBeDisabled();
    expect(screen.getByText('No events')).toBeInTheDocument();
  });
});
