import { SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { selectMapSettings, useMapSettings, type MapStyleId } from '../../store/mapSettings';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { SegmentedControl } from '../ui/SegmentedControl';

const STYLES = [
  { value: 'natural', label: 'Natural' },
  { value: 'political', label: 'Political' },
] as const satisfies readonly { value: MapStyleId; label: string }[];

const TOGGLES = [
  ['borders', 'Borders and disputed areas'],
  ['labels', 'Country and sea names'],
  ['cities', 'Cities'],
  ['markers', 'Event markers'],
] as const;

/** Disclosure panel (non-modal). Preferences are saved in this browser only. */
export function MapSettingsMenu() {
  const [open, setOpen] = useState(false);
  const settings = useMapSettings(useShallow(selectMapSettings));
  const update = useMapSettings((s) => s.set);
  const reset = useMapSettings((s) => s.reset);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <IconButton
        ref={buttonRef}
        tone="floating"
        label="Map settings"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen((o) => !o);
        }}
      >
        <SlidersHorizontal aria-hidden className="size-4" />
      </IconButton>
      <section
        id={panelId}
        hidden={!open}
        aria-label="Map settings"
        className="absolute top-0 right-full z-30 mr-2 w-72 rounded-md border border-rule bg-paper-raised p-4 shadow-panel"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg">Map settings</h2>
          <IconButton
            label="Close map settings"
            onClick={() => {
              setOpen(false);
              buttonRef.current?.focus();
            }}
          >
            <X aria-hidden className="size-4" />
          </IconButton>
        </div>
        <p className="mb-1.5 text-sm font-semibold">Style</p>
        <SegmentedControl
          label="Map style"
          options={STYLES}
          value={settings.style}
          onChange={(style) => {
            update({ style });
          }}
          className="shadow-none"
        />
        <fieldset className="mt-4 space-y-1">
          <legend className="mb-1 text-sm font-semibold">Show on the map</legend>
          {TOGGLES.map(([key, label]) => (
            <label key={key} className="flex h-10 items-center gap-3 text-sm text-ink">
              <input
                type="checkbox"
                checked={settings[key]}
                onChange={(e) => {
                  update({ [key]: e.target.checked });
                }}
                className="size-4 accent-[var(--color-ink)]"
              />
              {label}
            </label>
          ))}
          <label className="flex h-10 items-center gap-3 text-sm text-ink-muted">
            <input type="checkbox" disabled className="size-4" />
            Historical borders <span className="text-xs">(available later)</span>
          </label>
        </fieldset>
        <div className="mt-3 flex items-center justify-between border-t border-rule pt-3">
          <p className="text-xs text-ink-muted">Saved in this browser.</p>
          <Button variant="quiet" onClick={reset}>
            Reset
          </Button>
        </div>
      </section>
    </div>
  );
}
