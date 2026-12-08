import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { MapView, type SelectedCountry } from '../components/map/MapView';
import { ProjectionToggle } from '../components/map/ProjectionToggle';
import { parseMapUrlState, writeMapUrlState, type ProjectionMode } from '../utils/mapUrlState';

/** Phase 1 proof of concept: one map, globe ↔ flat, hover + select. */
export function ExplorerPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlState = useMemo(() => parseMapUrlState(searchParams), [searchParams]);
  const [initialView] = useState(() => ({ center: urlState.center, zoom: urlState.zoom }));
  const [selectedInfo, setSelectedInfo] = useState<SelectedCountry | null>(null);

  // Camera changes are frequent: debounce URL writes and use replace (no history spam).
  const viewTimer = useRef<number | undefined>(undefined);
  const handleViewChange = useCallback(
    (center: [number, number], zoom: number) => {
      window.clearTimeout(viewTimer.current);
      viewTimer.current = window.setTimeout(() => {
        setSearchParams(
          (prev) => writeMapUrlState(prev, { ...parseMapUrlState(prev), center, zoom }),
          { replace: true },
        );
      }, 250);
    },
    [setSearchParams],
  );
  useEffect(
    () => () => {
      window.clearTimeout(viewTimer.current);
    },
    [],
  );

  const update = useCallback(
    (patch: { projection?: ProjectionMode; selected?: string | null }) => {
      setSearchParams((prev) => writeMapUrlState(prev, { ...parseMapUrlState(prev), ...patch }), {
        replace: true,
      });
    },
    [setSearchParams],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') update({ selected: null });
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [update]);

  const selected = urlState.selected;
  const selectedName = selectedInfo?.id === selected ? selectedInfo.name : null;

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-ocean">
      <h1 className="sr-only">History Globe — map proof of concept</h1>
      <MapView
        initialCenter={initialView.center}
        initialZoom={initialView.zoom}
        projection={urlState.projection}
        selected={selected}
        onViewChange={handleViewChange}
        onSelect={(id) => {
          update({ selected: id });
        }}
        onSelectedResolved={setSelectedInfo}
      />
      <div className="absolute top-4 left-1/2 z-10 -translate-x-1/2">
        <ProjectionToggle
          value={urlState.projection}
          onChange={(projection) => {
            update({ projection });
          }}
        />
      </div>
      {selected && (
        <aside
          aria-label="Selected country"
          className="absolute bottom-10 left-4 z-10 w-72 rounded-lg bg-paper p-4 text-ink shadow-lg"
        >
          <p className="text-xs tracking-wide uppercase opacity-70">Selected country</p>
          <h2 className="mt-1 text-lg font-semibold">{selectedName ?? selected}</h2>
          <p className="mt-1 text-xs opacity-70">Modern border (Natural Earth)</p>
          <button
            type="button"
            onClick={() => {
              update({ selected: null });
            }}
            className="mt-3 rounded border border-ink/30 px-3 py-1 text-sm hover:bg-ink/10 focus-visible:outline-2 focus-visible:outline-ink"
          >
            Clear selection
          </button>
        </aside>
      )}
      <p className="absolute bottom-2 left-4 z-10 rounded bg-paper/80 px-2 py-0.5 text-xs text-ink">
        Proof of concept — placeholder styling
      </p>
    </main>
  );
}
