import { useEffect, useState } from 'react';

/** One record of src/data/countries.json (built by data-pipeline/basemap from Natural Earth). */
export interface Country {
  id: string; // ADM0_A3
  name: string;
  nameLong: string;
  aliases: string[];
  type: string;
  sovereign: string;
  continent: string;
  region: string;
  subregion: string;
  wikidata: string | null;
  label: [number, number];
  /** [west, south, east, north]; east may exceed 180 for antimeridian countries. */
  bbox: [number, number, number, number];
}

let cache: Promise<Country[]> | null = null;

/** Lazily loaded (own chunk): the index is only needed once someone searches or selects. */
export function loadCountries(): Promise<Country[]> {
  cache ??= import('../../data/countries.json').then((m) => m.default.countries as Country[]);
  return cache;
}

export function useCountries(): Country[] | null {
  const [countries, setCountries] = useState<Country[] | null>(null);
  useEffect(() => {
    let live = true;
    void loadCountries().then((list) => {
      if (live) setCountries(list);
    });
    return () => {
      live = false;
    };
  }, []);
  return countries;
}
